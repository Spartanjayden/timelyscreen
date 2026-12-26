import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { admin, api, call, choices, code, device, expire, keypad, person, upTo } from './helpers'

const setting = (k: string, v: string) => admin.query('update ts_private.settings set value = $2 where key = $1', [k, v])
const operator = randomUUID()
const lock = { days: 7, restrictions: { web: true, install: true }, terms: true, rules: '3' }
const one = async (u: string, id: string) => (await api(u, 'overview')).devices.find((d: any) => d.id === id)
const text = 'x'.repeat(200), day = 86400
const seal = (u: string, id: string, days = 21) => api(u, 'seal', { id, text, round: Math.ceil((Date.now() / 1000 + days * day - 1692803367) / 3) })
const shift = (id: string, by: string) => admin.query(`update ts_private.devices set started_at = started_at - $2::interval, unlock_at = unlock_at - $2::interval, sealed_until = sealed_until - $2::interval where id = $1`, [id, by])
const pass = (id: string, by: string) => admin.query(`update ts_private.emergencies set requested_at = requested_at - $2::interval, confirmed_at = confirmed_at - $2::interval, cancelled_at = cancelled_at - $2::interval, release_at = release_at - $2::interval where device_id = $1`, [id, by])
const release = (id: string) => call(operator, `select public.ts_operator('release', $1)`, [JSON.stringify({ id, body: 'Checked, a real need' })])
const experienced = (u: string, id: string) => admin.query(`insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days, done_days, recovery) values ($1, $2, 'x', 'iphone', now() - interval '9 days', now() - interval '2 days', 7, 0, 'second')`, [u, id])

const account = async (args: object = lock) => {
  const u = await person('annual'); const { id } = await device(u)
  if ((args as typeof lock).days > 7) await experienced(u, id)
  await api(u, 'configure', { id, ...args })
  const { password } = await api(u, 'account', { id })
  await api(u, 'account_ready', { id, confirmed: true })
  return { u, id, password: password as string }
}
const toConfirm = async (args?: object) => {
  const a = await account(args)
  await api(a.u, 'ready', { id: a.id })
  const r = await api(a.u, 'issue', { id: a.id, voice: '2' })
  await api(a.u, 'played', { id: a.id })
  return { ...a, pin: keypad(r.passes[0]), issued: r }
}
const running = async (args?: typeof lock) => {
  const a = await toConfirm(args)
  await api(a.u, 'proof', { id: a.id }); await api(a.u, 'proved', { id: a.id })
  await seal(a.u, a.id, (args?.days ?? 7) + 14); await api(a.u, 'sealed', { id: a.id })
  await api(a.u, 'activate', { id: a.id, confirmed: true })
  return a
}

beforeAll(async () => {
  await setting('modes', 'off'); await setting('lockdown', 'iphone:27'); await setting('mail_from', 'DETOXX <hello@example.test>')
  await admin.query(`select vault.create_secret('re_local', 'email_api_key') where not exists (select 1 from vault.secrets where name = 'email_api_key')`)
  await admin.query(`insert into auth.users(id, email, aud, role, instance_id) values ($1, $2, 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000')`, [operator, operator + '@example.test'])
  await admin.query('insert into ts_private.operators values ($1)', [operator])
})
afterAll(async () => {
  await setting('modes', 'on'); await setting('lockdown', ''); await setting('mail_from', '')
  await admin.query('delete from auth.users where id = $1', [operator])
  await admin.query(`delete from vault.secrets where name = 'email_api_key'`)
  await admin.end()
})

describe('what can be started', () => {
  it('is nothing until a version is open, email works and someone can answer', async () => {
    const u = await person('annual'); const { id } = await device(u)
    const ask = () => code(api(u, 'configure', { id, ...lock }))
    const offers = async () => (await call(null, 'select public.ts_offers()')).lockdown
    expect(await offers()).toEqual(['iphone:27'])
    for (const [off, on] of [
      [() => setting('lockdown', ''), () => setting('lockdown', 'iphone:27')],
      [() => setting('mail_from', ''), () => setting('mail_from', 'DETOXX <hello@example.test>')],
      [() => admin.query('delete from ts_private.operators'), () => admin.query('insert into ts_private.operators values ($1)', [operator])],
    ] as const) {
      await off(); expect(await ask()).toBe('closed'); expect(await offers()).toEqual([])
      expect(await code(device(u))).toBe('closed'); await on()
    }
    expect(await one(u, id)).toMatchObject({ status: 'draft', recovery: null })
    expect(await code(device(u, { os: '26' }))).toBe('closed')
    expect(await code(device(u, { kind: 'mac' }))).toBe('closed')
    expect(await ask()).toBe('ok')
    expect(await code(api(u, 'version', { id, os: '26' }))).toBe('closed')
    expect(await code(api(u, 'configure', { id, ...lock, os: '26' }))).toBe('closed')
  })
  it('is never a weaker setup, whatever the browser sends', async () => {
    const u = await person('annual'); const { id } = await device(u)
    for (const recovery of ['own', 'partner', 'solo', 'skip', 'second', undefined]) for (const rules of ['1', '2', undefined])
      expect(await code(api(u, 'configure', { id, ...choices, recovery, rules }))).not.toBe('ok')
    expect(await one(u, id)).toMatchObject({ status: 'draft', recovery: null })
    await api(u, 'configure', { id, ...lock, recovery: 'own', restrictions: { web: true } })
    expect(await one(u, id)).toMatchObject({ rules: 3, recovery: 'second', restrictions: { web: true, install: true, account: true } })
  })
  it('is one porn blocker, whatever the browser sends', async () => {
    const u = await person('annual'); const { id } = await device(u), all = { web: true, install: true, account: true }
    const save = async (restrictions: object) => (await api(u, 'configure', { id, ...lock, restrictions })).restrictions
    for (const x of [{}, { web: false }, { web: false, install: false, account: false }, { limits: 30, schedule: ['22:00', '07:00'], remove: true, sites: true }]) expect(await save(x)).toEqual(all)
    expect(await save({ ...all, reddit: true })).toEqual({ ...all, reddit: true }); expect(await save({ web: false, reddit: true })).toEqual({ ...all, reddit: true })
    for (const bad of [[], 'web', { reddit: 'yes' }]) expect(await code(save(bad as object))).toBe('invalid')
    // The filter has no hours: nothing about a time of day is kept anywhere.
    expect(JSON.stringify(await one(u, id))).not.toMatch(/schedule|limits/)
  })
  it('can be as long as the plan allows from the first one', async () => {
    for (const [plan, most] of [['monthly', 30], ['annual', 365]] as const) {
      const u = await person(plan); const { id } = await device(u)
      expect(await code(api(u, 'configure', { id, ...lock, days: most }))).toBe('ok'); expect(await code(api(u, 'configure', { id, ...lock, days: most + 1 }))).not.toBe('ok')
    }
  })
  it('starts with a week at most, if that rule is switched back on', async () => {
    const u = await person('annual'); const { id } = await device(u)
    await setting('first_week', 'on')
    expect(await code(api(u, 'configure', { id, ...lock, days: 8 }))).toBe('first_short')
    await experienced(u, id)
    expect(await code(api(u, 'configure', { id, ...lock, days: 90 }))).toBe('ok')
    await setting('first_week', 'off')
  })
  it('makes no code, and starts nothing, if it was closed during setup', async () => {
    const a = await account(); await api(a.u, 'ready', { id: a.id })
    const b = await toConfirm()
    await api(b.u, 'proof', { id: b.id }); await api(b.u, 'proved', { id: b.id }); await seal(b.u, b.id); await api(b.u, 'sealed', { id: b.id })
    await setting('lockdown', '')
    expect(await code(api(a.u, 'issue', { id: a.id, voice: '2' }))).toBe('closed')
    expect(await code(api(b.u, 'activate', { id: b.id, confirmed: true }))).toBe('closed')
    await api(b.u, 'interrupted', { id: b.id }); await api(b.u, 'resolve', { id: b.id, answer: 'show' })
    expect(await api(b.u, 'reveal', { id: b.id })).toMatchObject({ code: b.pin, account: b.password })
    await setting('lockdown', 'iphone:27')
  })
})

describe('the second account’s password', () => {
  it('is strong, stays the same, and is needed before the passcode', async () => {
    const u = await person('annual'); const { id } = await device(u)
    expect(await code(api(u, 'account', { id }))).toBe('wrong_state')
    await api(u, 'configure', { id, ...lock })
    expect(await code(api(u, 'account_ready', { id, confirmed: true }))).toBe('wrong_state')
    expect(await code(api(u, 'ready', { id }))).toBe('no_account')
    const { password, earlier } = await api(u, 'account', { id })
    expect(password).toMatch(/^Dx7(-[b-z2-9]{4}){4}$/); expect(earlier).toEqual([])
    expect((await api(u, 'account', { id })).password).toBe(password)
    expect(await code(api(u, 'account_ready', { id }))).toBe('invalid')
    await api(u, 'account_ready', { id, confirmed: true })
    expect(await code(api(u, 'ready', { id }))).toBe('ok')
    const seen = new Set((await admin.query('select ts_private.new_password() p from generate_series(1, 300)')).rows.map((r) => r.p))
    expect(seen.size).toBe(300)
  })
  it('cannot be read during a lockdown, or by anyone else, and never sits in a table', async () => {
    const { u, id, password } = await running(); const other = await person('annual')
    expect(await code(api(u, 'account', { id }))).toBe('wrong_state')
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    for (const op of ['account', 'account_ready', 'reveal', 'stop', 'sealed']) expect(await code(api(other, op, { id }))).toBe('not_found')
    expect(JSON.stringify(await api(u, 'overview'))).not.toContain(password)
    expect(JSON.stringify(await call(operator, `select public.ts_operator('overview', '{}')`))).not.toContain(password)
    const { rows } = await admin.query(`select table_name t from information_schema.tables where table_schema = 'ts_private' and table_type = 'BASE TABLE'`)
    for (const { t } of rows) expect((await admin.query(`select count(*)::int n from ts_private.${t} x where x::text like '%' || $1 || '%'`, [password])).rows[0].n, t).toBe(0)
  })
  it('comes back with the passcode on the date, with or without a plan', async () => {
    const { u, id, pin, password } = await running()
    await admin.query(`update ts_private.entitlements set status = 'canceled', period_end = now() - interval '1 day' where user_id = $1`, [u])
    await setting('lockdown', '')
    await expire(id)
    expect(await api(u, 'reveal', { id })).toMatchObject({ code: pin, account: password, earlierAccounts: [] })
    await setting('lockdown', 'iphone:27')
  })
  it('stays the same when the passcode has to be made again', async () => {
    const { u, id, pin, password } = await toConfirm()
    await api(u, 'interrupted', { id }); await api(u, 'resolve', { id, answer: 'not_set' })
    const again = await api(u, 'issue', { id, voice: '2' })
    await api(u, 'interrupted', { id }); await api(u, 'resolve', { id, answer: 'show' })
    expect(await api(u, 'reveal', { id })).toMatchObject({ code: keypad(again.passes[0]), earlier: [pin], account: password })
  })
  it('is kept through a restart until a new one replaces it, and deleted with the passcode', async () => {
    const { u, id, password } = await running()
    await expire(id); await api(u, 'reveal', { id }); await api(u, 'complete', { id, confirmed: true }); await api(u, 'restart', { id })
    expect(await one(u, id)).toMatchObject({ status: 'draft', accountReady: false, hasAccount: false, earlierCodes: 0 })
    await api(u, 'configure', { id, ...lock })
    const next = await api(u, 'account', { id })
    expect(next.earlier).toEqual([password]); expect(next.password).not.toBe(password)
    expect(await code(api(u, 'remove', { id }))).toBe('confirm_remove')
    await api(u, 'remove', { id, confirmed: true })
    expect((await admin.query('select count(*)::int n from vault.decrypted_secrets where decrypted_secret = any($1)', [[password, next.password]])).rows[0].n).toBe(0)
  })
  it('is purged a week after they finish', async () => {
    const { u, id, password } = await running()
    await expire(id); await api(u, 'reveal', { id }); await api(u, 'complete', { id, confirmed: true })
    await admin.query(`update ts_private.devices set purge_after = now() - interval '1 minute' where id = $1`, [id])
    await admin.query('select ts_private.tick()')
    expect((await admin.query('select count(*)::int n from vault.decrypted_secrets where decrypted_secret = $1', [password])).rows[0].n).toBe(0)
  })
})

describe('activation', () => {
  it('needs the lock check and the saved file, and gives the file both', async () => {
    const { u, id, pin, password, issued } = await toConfirm()
    const start = () => code(api(u, 'activate', { id, confirmed: true }))
    expect(issued).toMatchObject({ recovery: 'second', account: password })
    expect((await one(u, id)).held).toBe(true)
    expect(await start()).toBe('no_proof')
    const check = await api(u, 'proof', { id })
    expect(keypad(check.passes[0])).toBe(pin); expect(check.account).toBe(password)
    await api(u, 'proved', { id }); expect(await start()).toBe('no_spare')
    await seal(u, id); expect(await start()).toBe('no_spare')
    await api(u, 'sealed', { id }); expect(await start()).toBe('ok')
    expect(await one(u, id)).toMatchObject({ status: 'active', exits: { fixUntil: null, helpOpensAlone: false } })
  })
  it('refuses if we could not read back what we hold', async () => {
    const { u, id } = await toConfirm()
    await api(u, 'proof', { id }); await api(u, 'proved', { id }); await seal(u, id); await api(u, 'sealed', { id })
    await admin.query(`select vault.update_secret(account_id, 'gone') from ts_private.devices where id = $1`, [id])
    expect((await one(u, id)).held).toBe(false)
    expect(await code(api(u, 'activate', { id, confirmed: true }))).toBe('not_held')
    expect((await one(u, id)).status).toBe('awaiting_confirmation')
  })
})

describe('stopping early', () => {
  const long = { ...lock, days: 30 }
  it('has one door, which opens after three days for twelve hours', async () => {
    const { u, id, pin, password } = await running(long)
    for (const op of ['setup_wrong', 'change_mind', 'emergency']) expect(await code(api(u, op, { id, reason: 'fault', note: 'Something is broken' })), op).not.toBe('ok')
    await api(u, 'stop', { id })
    expect(await code(api(u, 'stop', { id }))).toBe('already_asked')
    expect((await one(u, id)).emergency).toMatchObject({ stage: 'waiting', kind: 'stop', urgent: false })
    for (const by of ['24 hours', '47 hours 59 minutes']) { await pass(id, by); expect(await code(api(u, 'reveal', { id }))).toBe('still_locked') }
    await pass(id, '2 minutes')
    expect(await api(u, 'reveal', { id })).toMatchObject({ code: pin, account: password })
  })
  it('closes again after twelve hours, and waits before another', async () => {
    const { u, id } = await running(long); await shift(id, '10 days')
    await api(u, 'stop', { id }); await pass(id, '84 hours 1 minute')
    expect((await one(u, id)).emergency).toBeNull()
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    expect(await code(api(u, 'stop', { id }))).toBe('cooling_off')
    await pass(id, '72 hours'); expect(await code(api(u, 'stop', { id }))).toBe('ok')
    await api(u, 'emergency_cancel', { id }); expect((await one(u, id)).emergency).toBeNull()
  })
  it('lets a person open an urgent one sooner, and only an urgent one', async () => {
    const { u, id, pin } = await running(long)
    expect(await code(api(u, 'stop', { id, reason: 'health', note: 'no' }))).toBe('invalid')
    await api(u, 'stop', { id })
    const row = async () => (await admin.query('select id, release_at from ts_private.emergencies where device_id = $1 and cancelled_at is null', [id])).rows[0]
    const before = await row(), listed = async () => (await call(operator, `select public.ts_operator('overview', '{}')`)).emergencies.find((x: any) => x.id === before.id)
    expect(await listed()).toBeUndefined(); expect(await code(release(before.id))).toBe('wrong_state')
    // Marking it urgent keeps the wait that has already run.
    await api(u, 'stop', { id, reason: 'work', note: 'My bank app is blocked' })
    expect(await row()).toEqual(before)
    expect(await listed()).toMatchObject({ reason: 'work', note: 'My bank app is blocked', state: 'waiting', recovery: 'second' })
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    await release(before.id)
    await pass(id, '40 hours')
    expect((await api(u, 'reveal', { id })).code).toBe(pin)
  })
  it('never opens an urgent one by itself before three days', async () => {
    const { u, id } = await running(long)
    await api(u, 'stop', { id, reason: 'safety', note: 'Someone needs help here' })
    await pass(id, '71 hours'); expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    await pass(id, '61 minutes'); expect(await code(api(u, 'reveal', { id }))).toBe('ok')
  })
  it('does not start a wait that would outlast the lockdown, unless something is wrong', async () => {
    const { u, id } = await running({ ...lock, days: 2 })
    expect(await code(api(u, 'stop', { id }))).toBe('ends_first')
    expect(await code(api(u, 'stop', { id, reason: 'fault', note: 'Everything is blocked' }))).toBe('ok')
  })
})

describe('keeping going', () => {
  it('never outlasts the saved file', async () => {
    const { u, id, pin, password } = await running()
    await shift(id, '7 days 1 hour')
    const { canAdd } = await one(u, id)
    expect(canAdd).toBe(13)
    expect(await code(api(u, 'extend', { id, days: 14 }))).toBe('file_first')
    await api(u, 'extend', { id, days: 13 })
    const d = await one(u, id)
    expect(d.status).toBe('extended'); expect(d.sealedUntil).not.toBeNull(); expect(Date.parse(d.sealedUntil)).toBeGreaterThanOrEqual(Date.parse(d.unlockAt))
    await shift(id, '13 days 1 hour')
    expect((await one(u, id)).canAdd).toBe(0)
    expect(await code(api(u, 'extend', { id, days: 1 }))).toBe('file_first')
    expect(await api(u, 'reveal', { id })).toMatchObject({ code: pin, account: password })
  })
})

it('leaves commitments made with the earlier modes exactly as they were', async () => {
  await setting('modes', 'on')
  const u = await person('annual')
  const run = await upTo(u, 'active'), half = await upTo(u, 'issued')
  await setting('modes', 'off')
  expect(await one(u, run.id)).toMatchObject({ rules: 1, recovery: 'own', exits: null, canAdd: null })
  expect(await code(api(u, 'stop', { id: run.id }))).toBe('wrong_state')
  expect(await code(api(u, 'account', { id: run.id }))).toBe('wrong_state')
  expect(await code(api(u, 'emergency', { id: run.id, reason: 'other' }))).toBe('ok')
  // A passcode that was already on its way can still be finished, extended and read.
  await api(u, 'interrupted', { id: half.id }); await api(u, 'resolve', { id: half.id, answer: 'set' })
  await api(u, 'activate', { id: half.id, confirmed: true }); await expire(half.id)
  await api(u, 'extend', { id: half.id, days: 60 }); await expire(half.id)
  expect(await api(u, 'reveal', { id: half.id })).toMatchObject({ code: keypad(half.passes[0]) })
})
