import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { admin, api, call, choices, code, device, expire, keypad, person } from './helpers'

const setting = (k: string, v: string) => admin.query('update ts_private.settings set value = $2 where key = $1', [k, v])
const operator = randomUUID()
const strict = { ...choices, recovery: 'skip', rules: '2', restrictions: { web: true, install: true, account: true } }
const modern = { ...choices, rules: '2' }
const one = async (u: string, id: string) => (await api(u, 'overview')).devices.find((d: any) => d.id === id)
const text = 'x'.repeat(200)
const shift = (id: string, by: string) => admin.query(`update ts_private.devices set started_at = started_at - $2::interval, unlock_at = unlock_at - $2::interval where id = $1`, [id, by])
const pass = (id: string, by: string) => admin.query(`update ts_private.emergencies set requested_at = requested_at - $2::interval, confirmed_at = confirmed_at - $2::interval, cancelled_at = cancelled_at - $2::interval, release_at = case when release_at = 'infinity' then release_at else release_at - $2::interval end where device_id = $1`, [id, by])
/** A request with its email check done, however email is set up in this database. */
const confirmed = async (u: string, id: string, args: object) => {
  await api(u, 'emergency', { id, ...args })
  await admin.query(`update ts_private.emergencies e set token_hash = extensions.digest('t', 'sha256') where device_id = $1 and confirmed_at is null and cancelled_at is null`, [id])
  await api(u, 'emergency_confirm', { id, token: 't' })
  return (await one(u, id)).emergency
}
const running = async (args: object = modern, days = 30) => {
  const u = await person('annual'); const { id } = await device(u)
  await api(u, 'configure', { id, ...args, days }); await api(u, 'ready', { id })
  const { passes } = await api(u, 'issue', { id, voice: '2' })
  await api(u, 'played', { id }); await api(u, 'activate', { id, confirmed: true })
  return { u, id, pin: keypad(passes[0]) }
}
const toConfirm = async () => {
  const u = await person('annual'); const { id } = await device(u)
  await api(u, 'configure', { id, ...strict }); await api(u, 'ready', { id })
  const { passes, recovery } = await api(u, 'issue', { id, voice: '2' })
  await api(u, 'played', { id })
  return { u, id, pin: keypad(passes[0]), recovery }
}
const seal = (u: string, id: string) => api(u, 'seal', { id, text, round: Math.ceil((Date.now() / 1000 + 21 * 86400 - 1692803367) / 3) })

beforeAll(async () => {
  await setting('strict_versions', 'iphone:27'); await setting('mail_from', 'DETOXX <hello@example.test>')
  await admin.query(`select vault.create_secret('re_local', 'email_api_key') where not exists (select 1 from vault.secrets where name = 'email_api_key')`)
  await admin.query(`insert into auth.users(id, email, aud, role, instance_id) values ($1, $2, 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000')`, [operator, operator + '@example.test'])
  await admin.query('insert into ts_private.operators values ($1)', [operator])
  await setting('strict', 'on')
})
afterAll(async () => {
  await setting('strict', 'off'); await setting('strict_versions', ''); await setting('mail_from', '')
  await admin.query('delete from auth.users where id = $1', [operator])
  await admin.query(`delete from vault.secrets where name = 'email_api_key'`)
  await admin.end()
})

describe('Strict', () => {
  it('is refused while it is off, on an untested version, without email and without a team', async () => {
    const u = await person('annual'); const { id } = await device(u)
    const ask = (x = {}) => code(api(u, 'configure', { id, ...strict, ...x }))
    const offers = () => call(null, 'select public.ts_offers()')
    expect(await offers()).toMatchObject({ strict: ['iphone:27'] })
    expect(await ask({ os: '26' })).toBe('strict_closed')
    for (const [off, on] of [
      [() => setting('strict', 'off'), () => setting('strict', 'on')],
      [() => setting('strict_versions', ''), () => setting('strict_versions', 'iphone:27')],
      [() => setting('mail_from', ''), () => setting('mail_from', 'DETOXX <hello@example.test>')],
      [() => admin.query('delete from ts_private.operators'), () => admin.query('insert into ts_private.operators values ($1)', [operator])],
    ] as const) { await off(); expect(await ask()).toBe('strict_closed'); expect(await offers()).toMatchObject({ strict: [] }); await on() }
    // Refused means refused: nothing weaker was saved in its place.
    expect(await one(u, id)).toMatchObject({ status: 'draft', recovery: null })
    expect(await ask()).toBe('ok')
    expect(await code(api(u, 'version', { id, os: '26' }))).toBe('strict_closed')
  })
  it('needs the blocks that close its quickest ways around, and a short first run', async () => {
    const u = await person('annual'); const { id } = await device(u)
    const ask = (x = {}) => code(api(u, 'configure', { id, ...strict, ...x }))
    expect(await ask({ restrictions: { web: true, install: true } })).toBe('invalid')
    expect(await ask({ restrictions: { web: true, account: true } })).toBe('invalid')
    expect(await ask({ rules: '1' })).toBe('invalid')
    expect(await ask({ days: 8 })).toBe('strict_first')
    await admin.query(`insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days, done_days, recovery) values ($1, $2, 'x', 'iphone', now() - interval '9 days', now() - interval '2 days', 7, 0, 'own')`, [u, id])
    expect(await ask({ days: 30 })).toBe('strict_first')
    await admin.query(`update ts_private.history set recovery = 'skip', ended_early_at = now() - interval '3 days' where owner_id = $1`, [u])
    expect(await ask({ days: 30 })).toBe('strict_first')
    await admin.query(`update ts_private.history set ended_early_at = null where owner_id = $1`, [u])
    expect(await ask({ days: 30 })).toBe('ok')
  })
  it('makes no code if it was paused during setup', async () => {
    const u = await person('annual'); const { id } = await device(u)
    await api(u, 'configure', { id, ...strict }); await api(u, 'ready', { id })
    await setting('strict', 'off')
    expect(await code(api(u, 'issue', { id, voice: '2' }))).toBe('strict_closed')
    await setting('strict', 'on')
    expect((await one(u, id)).hasCode).toBe(false)
  })
  it('starts only after our code opened the lock and the spare was saved', async () => {
    const { u, id, pin, recovery } = await toConfirm()
    const start = () => code(api(u, 'activate', { id, confirmed: true }))
    expect(recovery).toBe('skip')
    expect(await start()).toBe('no_proof')
    expect(await code(api(u, 'proved', { id }))).toBe('wrong_state')
    const { passes } = await api(u, 'proof', { id })
    expect(passes).toHaveLength(1); expect(keypad(passes[0])).toBe(pin)
    await api(u, 'proved', { id })
    expect(await start()).toBe('no_spare')
    await seal(u, id)
    expect(await start()).toBe('no_spare')
    expect((await api(u, 'sealed', { id })).text).toBe(text)
    expect(await one(u, id)).toMatchObject({ spareSaved: true, provedAt: expect.any(String) })
    // Another check means the last answer no longer counts.
    await api(u, 'proof', { id })
    expect(await start()).toBe('no_proof')
    await api(u, 'proved', { id }); await seal(u, id); await api(u, 'sealed', { id })
    expect(await start()).toBe('ok')
    expect(await code(api(u, 'proof', { id }))).toBe('wrong_state')
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
  })
  it('gives the code back if the check fails, and limits the checks', async () => {
    const { u, id, pin } = await toConfirm()
    for (let i = 0; i < 5; i++) await api(u, 'proof', { id })
    expect(await code(api(u, 'proof', { id }))).toBe('proof_limit')
    await api(u, 'interrupted', { id }); await api(u, 'resolve', { id, answer: 'show' })
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
  })
  it('never strands anyone when it is switched off or the plan ends', async () => {
    const { u, id, pin } = await toConfirm()
    await api(u, 'proof', { id }); await api(u, 'proved', { id }); await seal(u, id); await api(u, 'sealed', { id }); await api(u, 'activate', { id, confirmed: true })
    await setting('strict', 'off')
    await admin.query(`update ts_private.entitlements set status = 'canceled', period_end = now() - interval '1 day' where user_id = $1`, [u])
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    expect((await one(u, id)).exits).toMatchObject({ mindFrom: null, helpOpensAlone: true })
    await expire(id)
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
    await setting('strict', 'on')
  })
  it('checks nobody’s lock but their own, and only in Strict', async () => {
    const { id } = await toConfirm(); const other = await person('annual')
    for (const op of ['proof', 'proved', 'setup_wrong', 'change_mind']) expect(await code(api(other, op, { id }))).toBe('not_found')
    const u = await person('annual'); const { id: mine } = await device(u)
    await api(u, 'configure', { id: mine, ...modern }); await api(u, 'ready', { id: mine }); await api(u, 'issue', { id: mine, voice: '2' }); await api(u, 'played', { id: mine })
    expect(await code(api(u, 'proof', { id: mine }))).toBe('wrong_state')
  })
})

describe('getting out early', () => {
  it('undoes a setup mistake in the first hour, and not after', async () => {
    const a = await running()
    await api(a.u, 'setup_wrong', { id: a.id })
    expect((await api(a.u, 'reveal', { id: a.id })).code).toBe(a.pin)
    const b = await running(); await shift(b.id, '61 minutes')
    expect((await one(b.u, b.id)).exits.fixUntil).toBeNull()
    expect(await code(api(b.u, 'setup_wrong', { id: b.id }))).toBe('too_late')
    expect(await code(api(b.u, 'reveal', { id: b.id }))).toBe('still_locked')
  })
  it('makes a change of mind wait three days, for twelve hours', async () => {
    const { u, id, pin } = await running(); await shift(id, '2 hours')
    await api(u, 'change_mind', { id })
    expect((await one(u, id)).emergency).toMatchObject({ stage: 'waiting', kind: 'mind' })
    expect(await code(api(u, 'change_mind', { id }))).toBe('already_asked')
    for (const by of ['24 hours', '47 hours']) { await pass(id, by); expect(await code(api(u, 'reveal', { id }))).toBe('still_locked') }
    await pass(id, '61 minutes')
    expect((await one(u, id)).emergency.stage).toBe('open')
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
    expect((await admin.query(`select action from ts_private.audit where device_id = $1 order by id`, [id])).rows.map((r) => r.action)).toEqual(['change_of_mind_requested', 'change_of_mind', 'code_read'])
  })
  it.each(['cancelled', 'left to lapse'])('a change of mind that was %s cannot be asked for again for three days', async (how) => {
    const { u, id } = await running(); await shift(id, '10 days')
    await api(u, 'change_mind', { id })
    if (how === 'cancelled') await api(u, 'emergency_cancel', { id })
    else await pass(id, '85 hours')
    expect((await one(u, id)).emergency).toBeNull()
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    expect(await code(api(u, 'change_mind', { id }))).toBe('cooling_off')
    await pass(id, '70 hours'); expect(await code(api(u, 'change_mind', { id }))).toBe('cooling_off')
    await pass(id, '3 hours'); expect(await code(api(u, 'change_mind', { id }))).toBe('ok')
  })
  it('does not start a wait that would outlast the commitment', async () => {
    const { u, id } = await running(modern, 3); await shift(id, '1 hour')
    expect(await code(api(u, 'change_mind', { id }))).toBe('ends_first')
  })
  it('asks what is wrong, and opens by itself once', async () => {
    const { u, id, pin } = await running(); await shift(id, '2 hours')
    expect(await code(api(u, 'emergency', { id, reason: 'other', note: 'I just want it back now' }))).toBe('invalid')
    expect(await code(api(u, 'emergency', { id, reason: 'fault', note: 'no' }))).toBe('invalid')
    expect(await confirmed(u, id, { reason: 'fault', note: 'My bank app is blocked' })).toMatchObject({ stage: 'waiting', kind: 'help' })
    await api(u, 'emergency_cancel', { id })
    expect(await confirmed(u, id, { reason: 'health', note: 'I need another app for this' })).toMatchObject({ stage: 'review' })
    await pass(id, '90 days')
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    const seen = (await call(operator, `select public.ts_operator('overview', '{}')`)).emergencies.find((x: any) => x.email.startsWith(u))
    expect(seen).toMatchObject({ state: 'review', note: 'I need another app for this', releaseAt: null, recovery: 'own' })
    await call(operator, `select public.ts_operator('release', $1)`, [JSON.stringify({ id: seen.id, body: 'Checked, a real need' })])
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
  })
  it('lets a real problem replace a waiting change of mind, and shows operators only problems', async () => {
    const { u, id } = await running(); await shift(id, '2 hours')
    await api(u, 'change_mind', { id })
    const { rows: [{ id: request }] } = await admin.query('select id from ts_private.emergencies where device_id = $1', [id])
    expect(await code(call(operator, `select public.ts_operator('release', $1)`, [JSON.stringify({ id: request, body: 'They asked very nicely' })]))).not.toBe('ok')
    expect((await call(operator, `select public.ts_operator('overview', '{}')`)).emergencies.some((x: any) => x.id === request)).toBe(false)
    expect(await confirmed(u, id, { reason: 'safety', note: 'Someone needs help here' })).toMatchObject({ stage: 'waiting', kind: 'help' })
    await api(u, 'emergency_cancel', { id })
    expect(await code(api(u, 'change_mind', { id }))).toBe('cooling_off')
  })
  it('forgets what was written after 30 days', async () => {
    const { u, id } = await running(); await confirmed(u, id, { reason: 'health', note: 'Something private here' })
    await admin.query(`update ts_private.emergencies set requested_at = now() - interval '31 days' where device_id = $1`, [id])
    await admin.query('select ts_private.tick()')
    expect((await admin.query('select note from ts_private.emergencies where device_id = $1', [id])).rows).toEqual([{ note: null }])
  })
  it('leaves commitments agreed under the first terms exactly as they were', async () => {
    const { u, id, pin } = await running(choices)
    expect(await one(u, id)).toMatchObject({ rules: 1, exits: null })
    expect(await code(api(u, 'setup_wrong', { id }))).toBe('too_late')
    expect(await code(api(u, 'change_mind', { id }))).toBe('wrong_state')
    for (let i = 0; i < 2; i++) { expect(await confirmed(u, id, { reason: 'other' })).toMatchObject({ stage: 'waiting' }); if (!i) await api(u, 'emergency_cancel', { id }) }
    await pass(id, '25 hours')
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
  })
  it('still speaks to the app that was released before it', async () => {
    const u = await person('annual'); const { id } = await device(u)
    await api(u, 'configure', { id, ...choices }); await api(u, 'ready', { id })
    const r = await api(u, 'issue', { id })
    expect(Object.keys(r).sort()).toEqual(['days', 'passes'])
    expect(r.passes.flat().some((c: string) => c[0] === 'n')).toBe(false)
  })
})
