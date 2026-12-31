import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { admin, api, call, choices, code, configureWebhook, device, expire, keypad, person, stripe, subscription, upTo } from './helpers'

beforeAll(configureWebhook)
afterAll(() => admin.end())
const one = async (u: string, id: string) => (await api(u, 'overview')).devices.find((d: any) => d.id === id)

describe('commitment', () => {
  it('holds the exact code that was spoken, then returns it after the end date', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'active')
    expect(keypad(passes[0])).toBe(keypad(passes[1]))
    expect(passes[0]).not.toEqual(passes[1])
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    const d = await one(u, id)
    expect(Date.parse(d.unlockAt) - Date.parse(d.startedAt)).toBe(7 * 864e5)
    await expire(id)
    expect((await one(u, id)).status).toBe('expired')
    expect(await api(u, 'reveal', { id })).toEqual({ code: keypad(passes[0]), earlier: [], share: null })
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
  })

  it('never includes a code in the overview', async () => {
    const u = await person('annual')
    await upTo(u, 'active')
    expect(JSON.stringify(await api(u, 'overview'))).not.toMatch(/"(code|pin|secret\w*|passes)"/i)
  })

  it('extends an ended commitment, but not a running or revealed one', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'active')
    expect(await code(api(u, 'extend', { id, days: 3 }))).toBe('wrong_state')
    await expire(id)
    const d = await api(u, 'extend', { id, days: 30 })
    expect(d).toMatchObject({ status: 'extended', extensions: 1, days: 30 })
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    await expire(id)
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
    expect(await code(api(u, 'extend', { id, days: 3 }))).toBe('wrong_state')
  })

  it('keeps the code for a week after completion, then purges it', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'expired')
    expect(await code(api(u, 'complete', { id, confirmed: true }))).toBe('wrong_state')
    await api(u, 'reveal', { id })
    expect(await code(api(u, 'complete', { id }))).toBe('invalid')
    await api(u, 'complete', { id, confirmed: true })
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
    const { rows: [{ secret_id }] } = await admin.query('select secret_id from ts_private.devices where id=$1', [id])
    await admin.query(`update ts_private.devices set purge_after = now() where id=$1`, [id])
    expect((await one(u, id)).hasCode).toBe(false)
    expect((await admin.query('select 1 from vault.secrets where id=$1', [secret_id])).rowCount).toBe(0)
    expect((await api(u, 'restart', { id })).status).toBe('draft')
  })
})

describe('allowed transitions', () => {
  const ops: Record<string, object> = {
    configure: choices, ready: {}, issue: {}, played: {}, interrupted: {}, resolve: { answer: 'set' }, activate: { confirmed: true },
    extend: { days: 1 }, reveal: {}, complete: { confirmed: true }, restart: {}, remove: { confirmed: true },
  }
  const allowed: Record<string, string[]> = {
    draft: ['configure', 'remove'],
    configuring: ['configure', 'ready', 'remove'],
    ready_for_passcode: ['configure', 'ready', 'issue', 'remove'],
    passcode_issued: ['played', 'interrupted'],
    awaiting_confirmation: ['played', 'interrupted', 'activate'],
    recovery_required: ['interrupted', 'resolve'],
    active: ['activate'],
    expired: ['extend', 'reveal'],
    extended: ['activate'],
    revealed: ['reveal', 'complete'],
    completed: ['reveal', 'complete', 'restart', 'remove'],
  }
  it.each(Object.keys(allowed))('from %s', async (state) => {
    const u = await person('lifetime')
    for (const [op, args] of Object.entries(ops)) {
      let id: string
      if (state === 'draft' || state === 'configuring') {
        id = (await device(u)).id
        if (state === 'configuring') await api(u, 'configure', { id, ...choices })
      } else {
        const stage = { ready_for_passcode: 'ready', passcode_issued: 'issued', awaiting_confirmation: 'awaiting', recovery_required: 'issued', active: 'active' }[state] ?? 'expired'
        id = (await upTo(u, stage as any)).id
        if (state === 'recovery_required') await api(u, 'interrupted', { id })
        if (state === 'extended') await api(u, 'extend', { id, days: 2 })
        if (state === 'revealed' || state === 'completed') await api(u, 'reveal', { id })
        if (state === 'completed') await api(u, 'complete', { id, confirmed: true })
      }
      expect((await one(u, id)).status).toBe(state)
      expect([op, (await code(api(u, op, { id, ...args }))) === 'ok']).toEqual([op, allowed[state].includes(op)])
      // Clear away directly so that the plan's device limit does not interfere.
      await admin.query('select ts_private.purge($1)', [id])
        .catch(() => admin.query(`update ts_private.devices set status='completed' where id=$1`, [id]).then(() => admin.query('select ts_private.purge($1)', [id])))
      await admin.query('delete from ts_private.devices where id=$1', [id])
      await admin.query('delete from ts_private.device_events where owner_id=$1', [u])
    }
  })
})

describe('interrupted setup', () => {
  it('keeps the earlier code when setup is repeated, and shows both at the end', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'issued')
    await api(u, 'interrupted', { id })
    await api(u, 'resolve', { id, answer: 'not_set' })
    const again = (await api(u, 'issue', { id })).passes
    expect(keypad(again[0])).not.toBe(keypad(passes[0]))
    await api(u, 'played', { id }); await api(u, 'activate', { id, confirmed: true }); await expire(id)
    expect(await api(u, 'reveal', { id })).toEqual({ code: keypad(again[0]), earlier: [keypad(passes[0])], share: null })
  })
  it('returns the code when the device is stuck before the commitment starts', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'awaiting')
    await api(u, 'interrupted', { id })
    expect(await code(api(u, 'remove', { id, confirmed: true }))).toBe('codes_held')
    await api(u, 'resolve', { id, answer: 'show' })
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
    expect(await code(api(u, 'activate', { id, confirmed: true }))).toBe('wrong_state')
  })
  it('plays instructions once, even when two tabs ask together', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'ready')
    const r = await Promise.all(Array.from({ length: 6 }, () => code(api(u, 'issue', { id }))))
    expect(r.filter((x) => x === 'ok')).toHaveLength(1)
    expect(r.filter((x) => x === 'already_issued')).toHaveLength(5)
  })
  it('extends once when the button is pressed twice', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'expired')
    const r = await Promise.all([1, 2, 3].map(() => code(api(u, 'extend', { id, days: 5 }))))
    expect(r.filter((x) => x === 'ok')).toHaveLength(1)
    expect((await one(u, id)).extensions).toBe(1)
  })
  it('limits attempts per day', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'ready')
    for (let i = 0; i < 12; i++) {
      await api(u, 'issue', { id }); await api(u, 'interrupted', { id }); await api(u, 'resolve', { id, answer: 'not_set' })
    }
    expect(await code(api(u, 'issue', { id }))).toBe('rate_limited')
  })
})

describe('authorization', () => {
  it('hides one customer’s devices from another', async () => {
    const [a, b] = [await person('annual'), await person('annual')]
    const { id } = await upTo(a, 'expired')
    expect((await api(b, 'overview')).devices).toEqual([])
    for (const op of ['reveal', 'extend', 'remove', 'rename', 'issue', 'resolve', 'complete'])
      expect(await code(api(b, op, { id, days: 1, name: 'x', confirmed: true }))).toBe('not_found')
  })
  it('refuses visitors and direct access', async () => {
    const u = await person('annual')
    expect(await code(api(null, 'overview'))).toBe('42501')
    for (const who of [u, null]) {
      for (const t of ['devices', 'retired_codes', 'entitlements', 'device_events', 'support_requests', 'billing_events', 'history', 'audit', 'outbox', 'emergencies', 'settings', 'operators', 'support_events'])
        expect(await code(call(who, `select * from ts_private.${t}`))).toBe('42501')
      expect(await code(call(who, 'select * from vault.decrypted_secrets'))).toBe('42501')
      expect(await code(call(who, `select ts_private.read_code(gen_random_uuid())`))).toBe('42501')
      expect(await code(call(who, `select ts_private.grant_access('a','annual',now())`))).toBe('42501')
      expect(await code(call(who, `select ts_private.emergency_release(gen_random_uuid())`))).toBe('42501')
    }
  })
  it('gives new functions in the private schema no default access', async () => {
    const { rows } = await admin.query(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'ts_private' and has_function_privilege('authenticated', p.oid, 'execute') order by 1`)
    expect(rows.map((r) => r.proname)).toEqual(['api', 'billing_ids', 'contact', 'offers', 'operator'])
  })
  it('takes messages from people who cannot sign in, within limits', async () => {
    const from = `${randomUUID()}@example.test`
    const send = (who: string, body: string) => code(call(null, 'select public.ts_contact($1, $2)', [who, body]))
    expect(await send('nonsense', 'I cannot sign in to my account')).toBe('invalid')
    expect(await send(from, 'short')).toBe('invalid')
    for (let i = 0; i < 3; i++) expect(await send(from, 'I cannot sign in to my account ' + i)).toBe('ok')
    expect(await send(from, 'I cannot sign in to my account 3')).toBe('rate_limited')
  })
  it('validates input', async () => {
    const u = await person('annual')
    expect(await code(device(u, { name: '  ' }))).toBe('invalid')
    expect(await code(device(u, { kind: 'windows' }))).toBe('invalid')
    const { id } = await device(u)
    for (const bad of [{ days: 0 }, { days: 366 }, { recovery: 'none' }, { restrictions: [] }]) expect(await code(api(u, 'configure', { id, ...choices, ...bad }))).toBe('invalid')
    expect(await code(api(u, 'configure', { id, ...choices, terms: false }))).toBe('terms')
  })
})

describe('plans', () => {
  it('requires a plan and enforces its limits', async () => {
    expect(await code(device(await person()))).toBe('no_plan')
    const u = await person('monthly')
    const ids = []
    for (let i = 0; i < 5; i++) ids.push((await device(u)).id)
    expect(await code(device(u))).toBe('device_limit')
    expect(await code(api(u, 'configure', { id: ids[0], ...choices, days: 31 }))).toBe('day_limit')
    expect(await code(api(u, 'configure', { id: ids[0], ...choices, days: 30 }))).toBe('ok')
  })
  it('counts devices correctly when several are added at once', async () => {
    const u = await person('monthly')
    const r = await Promise.all(Array.from({ length: 9 }, () => code(device(u))))
    expect(r.filter((x) => x === 'ok')).toHaveLength(5)
  })
  it('never withholds a code because a plan ended', async () => {
    const u = await person('annual')
    const { id, passes } = await upTo(u, 'expired')
    const started = await upTo(u, 'awaiting')
    await admin.query(`update ts_private.entitlements set status='canceled' where user_id=$1`, [u])
    expect(await code(api(u, 'extend', { id, days: 1 }))).toBe('no_plan')
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
    expect(await code(api(u, 'activate', { id: started.id, confirmed: true }))).toBe('ok')
    expect(await code(device(u))).toBe('no_plan')
  })
  it('allows seven days of grace after a failed renewal', async () => {
    const u = await person('monthly', '-6 days')
    await admin.query(`update ts_private.entitlements set status='past_due' where user_id=$1`, [u])
    expect((await api(u, 'overview')).account.entitled).toBe(true)
    await admin.query(`update ts_private.entitlements set period_end=now()-interval '8 days' where user_id=$1`, [u])
    expect((await api(u, 'overview')).account.entitled).toBe(false)
  })
})

describe('billing webhook', () => {
  const plan = async (u: string) => (await api(u, 'overview')).account
  it('rejects forged, altered and old messages', async () => {
    const u = await person()
    const ev = subscription(u)
    expect(await code(stripe(ev, { secret: 'wrong' }))).toBe('bad_signature')
    expect(await code(stripe(ev, { t: Math.floor(Date.now() / 1000) - 400 }))).toBe('bad_signature')
    expect(await code(call(null, 'select public.ts_billing_webhook($1,$2)', ['{}', 'garbage']))).toBe('bad_signature')
    expect((await plan(u)).entitled).toBe(false)
  })
  it('follows a subscription through upgrade, late events and cancellation', async () => {
    const u = await person()
    const first = subscription(u, { type: 'customer.subscription.created' })
    await stripe(first)
    expect(await plan(u)).toMatchObject({ plan: 'monthly', entitled: true, maxDays: 30 })
    expect(await stripe(first)).toEqual({ duplicate: true })
    await stripe(subscription(u, {}, 'annual'))
    expect(await plan(u)).toMatchObject({ plan: 'annual', maxDays: 365 })
    expect(await stripe(subscription(u, { created: first.created - 100 }, 'monthly'))).toEqual({ ignored: 'stale' })
    await stripe(subscription(u, { cancel: true }, 'annual'))
    expect(await plan(u)).toMatchObject({ entitled: true, cancelAtPeriodEnd: true })
    await stripe(subscription(u, { type: 'customer.subscription.deleted', status: 'canceled' }, 'annual'))
    expect((await plan(u)).entitled).toBe(false)
  })
  it('limits a lockdown to 7 days during a free trial, then to the plan, and returns the passcode if it is cancelled', async () => {
    const u = await person()
    await stripe(subscription(u, { type: 'customer.subscription.created', status: 'trialing' }, 'annual'))
    expect(await plan(u)).toMatchObject({ status: 'trialing', entitled: true, customer: true, maxDays: 7, maxDevices: 5 })
    const { id } = await device(u)
    expect(await code(api(u, 'configure', { id, ...choices, days: 8 }))).toBe('day_limit')
    await stripe(subscription(u, {}, 'annual'))
    expect(await plan(u)).toMatchObject({ status: 'active', maxDays: 365 })
    const v = await person()
    await stripe(subscription(v, { status: 'trialing' }))
    const run = await upTo(v, 'active')
    await stripe(subscription(v, { type: 'customer.subscription.deleted', status: 'canceled' }))
    expect(await plan(v)).toMatchObject({ entitled: false, maxDays: 0, customer: true })
    await expire(run.id)
    expect((await api(v, 'reveal', { id: run.id })).code).toBe(keypad(run.passes[0]))
  })
  it('grants lifetime access, asks to stop the old subscription, and revokes on refund', async () => {
    const u = await person()
    await stripe(subscription(u))
    const paid = { id: 'evt_' + u, type: 'checkout.session.completed', created: Math.floor(Date.now() / 1000), data: { object: { client_reference_id: u, customer: 'cus_' + u, mode: 'payment', payment_status: 'paid', payment_intent: 'pi_' + u } } }
    expect(await stripe(paid)).toEqual({ ok: true, cancel: 'sub_' + u })
    await stripe(subscription(u, { type: 'customer.subscription.deleted', status: 'canceled' }))
    expect(await plan(u)).toMatchObject({ plan: 'lifetime', entitled: true, maxDevices: 10 })
    await stripe({ id: 'evt_r' + u, type: 'charge.refunded', created: 1, data: { object: { customer: 'cus_' + u, refunded: true, payment_intent: 'pi_' + u } } })
    expect((await plan(u)).entitled).toBe(false)
  })
  it('ignores an unpaid checkout', async () => {
    const u = await person()
    await stripe({ id: 'evt_' + u, type: 'checkout.session.completed', created: 1, data: { object: { client_reference_id: u, customer: 'cus_' + u, mode: 'payment', payment_status: 'unpaid' } } })
    expect((await plan(u)).entitled).toBe(false)
  })
})

describe('account deletion', () => {
  it('is refused while a code is held, and otherwise removes everything', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'expired')
    expect(await code(api(u, 'delete_account'))).toBe('codes_held')
    await api(u, 'reveal', { id }); await api(u, 'complete', { id, confirmed: true })
    expect(await api(u, 'delete_account')).toBe(true)
    for (const t of ['devices where owner_id', 'device_events where owner_id', 'entitlements where user_id'])
      expect((await admin.query(`select 1 from ts_private.${t} = $1`, [u])).rowCount).toBe(0)
    expect((await admin.query('select 1 from auth.users where id=$1', [u])).rowCount).toBe(0)
  })
})
