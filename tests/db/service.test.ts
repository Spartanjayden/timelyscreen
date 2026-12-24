import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { admin, api, call, choices, code, device, expire, keypad, person, upTo } from './helpers'

const one = async (u: string, id: string) => (await api(u, 'overview')).devices.find((d: any) => d.id === id)
const op = (u: string | null, name: string, args: object = {}) => call(u, 'select public.ts_operator($1, $2)', [name, JSON.stringify(args)])
const setting = (k: string, v: string) => admin.query('update ts_private.settings set value = $2 where key = $1', [k, v])
const outbox = async (to: string, template: string) => (await admin.query('select * from ts_private.outbox where recipient = $1 and template = $2 order by created_at', [to, template])).rows
const mailOf = (u: string) => `${u}@example.test`

// A stand-in for the email provider. The database reaches it at the address it sees us from.
const inbox: { key: string; to: string[]; subject: string; text: string; html: string }[] = []
const refuse = new Set<string>()
const provider = createServer((q, r) => {
  let raw = ''
  q.on('data', (c) => (raw += c)).on('end', () => {
    const m = JSON.parse(raw)
    if (refuse.has(m.to[0])) { r.statusCode = 500; return r.end('{}') }
    inbox.push({ ...m, key: String(q.headers['idempotency-key']) }); r.end('{"id":"1"}')
  })
})
beforeAll(async () => {
  await new Promise<void>((r) => provider.listen(0, '0.0.0.0', r))
  const { rows: [{ host }] } = await admin.query('select host(inet_client_addr()) host')
  await setting('mail_endpoint', `http://${host}:${(provider.address() as AddressInfo).port}/emails`)
  await setting('mail_from', 'DETOXXX <hello@example.test>')
  await setting('solo_lock', 'on')
  await admin.query(`select vault.create_secret('re_local', 'email_api_key') where not exists (select 1 from vault.secrets where name = 'email_api_key')`)
})
afterAll(async () => {
  await setting('mail_from', ''); await setting('solo_lock', 'off'); await setting('team_email', '')
  await admin.query(`delete from vault.secrets where name = 'email_api_key'`)
  provider.close(); await admin.end()
})
async function received(to: string, subject: RegExp) {
  for (let i = 0; i < 60; i++) {
    await admin.query('select ts_private.tick()')
    const m = inbox.find((x) => x.to[0] === to && subject.test(x.subject))
    if (m) return m
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('No email for ' + to)
}

describe('choices', () => {
  const save = async (restrictions: object, extra = {}) => { const u = await person('annual'); const { id } = await device(u); return (await api(u, 'configure', { id, ...choices, restrictions, ...extra })).restrictions }
  it('drops a website list when the website filter is off', async () => {
    expect(await save({ install: true, sites: true })).toEqual({ install: true })
    expect(await save({ web: true, sites: true, browsing: 'private' })).toEqual({ web: true, sites: true })
  })
  it('refuses choices that make no sense', async () => {
    for (const bad of [{}, { sites: true }, { web: 'yes' }, { limits: 2 }, { limits: 9999 }, { limits: '30; drop' }, { schedule: ['22:00', '22:00'] }, { schedule: ['25:00', '07:00'] }, { schedule: ['22:00'] }, { web: false }])
      expect([bad, await code(save(bad))]).toEqual([bad, 'invalid'])
    expect(await save({ limits: 45, schedule: ['22:00', '07:00'] })).toEqual({ limits: 45, schedule: ['22:00', '07:00'] })
  })
  it('lets the software version change until a code exists', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'ready')
    expect(await api(u, 'version', { id, os: '26' })).toMatchObject({ os: '26', status: 'configuring', guideStep: 0 })
    expect(await code(api(u, 'version', { id, os: '12' }))).toBe('invalid')
    expect(await api(u, 'configure', { id, ...choices, os: '27' })).toMatchObject({ os: '27' })
    await api(u, 'ready', { id }); await api(u, 'issue', { id })
    expect(await code(api(u, 'version', { id, os: '26' }))).toBe('wrong_state')
  })
  it('says so when a place in the guide cannot be saved', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'ready')
    expect(await code(api(u, 'progress', { id, step: 3 }))).toBe('wrong_state')
    await api(u, 'configure', { id, ...choices })
    expect((await api(u, 'progress', { id, step: 3 })).guideStep).toBe(3)
    expect(await code(api(u, 'progress', { id, step: -1 }))).toBe('invalid')
  })
  it('remembers a finished practice', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'ready')
    expect((await api(u, 'overview')).practiced).toBe(false)
    await api(u, 'practiced', { id })
    expect((await api(u, 'overview')).practiced).toBe(true)
  })
})

describe('history', () => {
  it('counts completed days across an extension, and keeps them when the device is removed', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'expired')
    const h = async () => (await api(u, 'overview')).history
    await admin.query(`update ts_private.history set ends_at = now() where device_id = $1`, [id])
    expect(await h()).toMatchObject([{ days: 7, doneDays: 7, extensions: 0 }])
    await api(u, 'extend', { id, days: 14 })
    expect(await h()).toMatchObject([{ days: 21, doneDays: 7, extensions: 1, endedEarlyAt: null }])
    await expire(id); await api(u, 'reveal', { id }); await api(u, 'complete', { id, confirmed: true }); await api(u, 'remove', { id, confirmed: true })
    expect(await h()).toHaveLength(1)
  })
})

describe('support', () => {
  it('gives a reference, tells both sides, and carries a conversation', async () => {
    const u = await person('annual'), team = `team-${randomUUID()}@example.test`
    await setting('team_email', team)
    const { reference, mail } = await api(u, 'support', { message: 'The keypad never appeared', topic: 'setup' })
    expect(reference).toMatch(/^DX-[A-Z2-9]{6}$/); expect(mail).toBe(true)
    expect((await api(u, 'support', { message: 'The keypad never appeared', topic: 'setup' })).reference).toBe(reference)
    expect((await received(mailOf(u), /We have your message/)).text).toContain(reference)
    expect((await received(team, /Support/)).text).not.toContain('keypad')

    const agent = await person(); await admin.query('insert into ts_private.operators values ($1)', [agent])
    const t = (await op(agent, 'overview')).tickets.find((x: any) => x.reference === reference)
    expect(t).toMatchObject({ topic: 'setup', status: 'open', email: mailOf(u) })
    await op(agent, 'reply', { id: t.id, body: 'Tap <b>Lock</b> first.\n\nThen wait.' })
    const reply = await received(mailOf(u), /Reply to/)
    expect(reply.text).toContain('Tap <b>Lock</b> first.'); expect(reply.html).toContain('&lt;b&gt;Lock')
    expect((await api(u, 'tickets'))[0]).toMatchObject({ status: 'answered', events: [{ author: 'customer' }, { author: 'team' }] })
    await api(u, 'ticket_reply', { ticket: t.id, message: 'That worked' })
    expect((await api(u, 'tickets'))[0].status).toBe('open')
    expect(await code(api(await person(), 'ticket_reply', { ticket: t.id, message: 'Not mine' }))).toBe('not_found')
  })
  it('keeps everyone else out of the operator tools, and keeps codes out of them', async () => {
    const u = await person('annual'); await upTo(u, 'active')
    for (const o of ['overview', 'reply', 'close', 'release']) expect(await code(op(u, o, { id: randomUUID(), body: 'x' }))).toBe('not_found')
    expect(await code(op(null, 'overview'))).toBe('42501')
    await admin.query('insert into ts_private.operators values ($1)', [u])
    expect(JSON.stringify(await op(u, 'overview'))).not.toMatch(/"(code|pin|secret\w*|passes|token\w*|share)"/i)
  })
})

describe('email', () => {
  it('tries again after a failure, sends once, and forgets the contents', async () => {
    const u = await person('annual'), to = mailOf(u)
    refuse.add(to)
    await upTo(u, 'active')
    for (let i = 0; i < 40 && !(await outbox(to, 'started'))[0].error; i++) { await admin.query('select ts_private.tick()'); await new Promise((r) => setTimeout(r, 200)) }
    expect((await outbox(to, 'started'))[0]).toMatchObject({ status: 'queued', error: 'HTTP 500', attempts: 1 })
    refuse.delete(to)
    await admin.query('update ts_private.outbox set next_at = now() where recipient = $1', [to])
    const m = await received(to, /You are all set/)
    for (let i = 0; i < 40 && (await outbox(to, 'started'))[0].status !== 'sent'; i++) { await admin.query('select ts_private.tick()'); await new Promise((r) => setTimeout(r, 200)) }
    expect((await outbox(to, 'started'))[0]).toMatchObject({ status: 'sent', data: {} })
    expect(inbox.filter((x) => x.key === m.key)).toHaveLength(1)
  })
  it('announces the end of a commitment once', async () => {
    const u = await person('annual'); await upTo(u, 'expired')
    await received(mailOf(u), /Your date has arrived/)
    await admin.query('select ts_private.tick()')
    expect(await outbox(mailOf(u), 'ended')).toHaveLength(1)
  })
  it('never keeps a message to send days later', async () => {
    const to = `${randomUUID()}@example.test`
    await admin.query(`insert into ts_private.outbox(recipient, template, created_at) values ($1, 'ended', now() - interval '2 days')`, [to])
    await admin.query('select ts_private.tick()')
    expect((await outbox(to, 'ended'))[0].status).toBe('expired')
  })
  it('has plain subjects', async () => {
    const all = ['ticket_received', 'ticket_team', 'ticket_reply', 'started', 'ended', 'emergency_confirm', 'emergency_waiting', 'emergency_open', 'emergency_released', 'emergency_team']
    for (const t of all) {
      const { rows: [{ r }] } = await admin.query('select ts_private.render($1, $2) r', [t, { device: 'My iPhone', id: 'x', days: 1, until: '2027-01-01T00:00:00Z', token: 't', reference: 'DX-AAAAAA', topic: 'setup', reason: 'work', body: 'hello', member: true }])
      expect(r.subject, t).toBeTruthy(); expect(r.text && r.html, t).toBeTruthy()
      expect(r.subject).not.toMatch(/porn|adult|detoxxx|addict|passcode/i)
    }
  })
})

describe('emergency route', () => {
  const token = async (u: string) => (await received(mailOf(u), /Confirm your request/)).text.match(/token=([0-9a-f]+)/)![1]
  const stage = async (u: string, id: string) => (await one(u, id)).emergency?.stage ?? null
  it('checks by email, waits a day, releases, records it and tells the owner', async () => {
    const u = await person('annual'); const { id, passes } = await upTo(u, 'active')
    expect(await code(api(u, 'emergency', { id, reason: 'bored' }))).toBe('invalid')
    await api(u, 'emergency', { id, reason: 'safety' })
    expect(await stage(u, id)).toBe('confirm')
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    expect(await code(api(u, 'emergency_confirm', { id, token: 'wrong' }))).toBe('bad_link')
    const t = await token(u)
    await api(u, 'emergency_confirm', { id, token: t })
    const e = (await one(u, id)).emergency
    expect(e.stage).toBe('waiting'); expect(Date.parse(e.releaseAt) - Date.now()).toBeGreaterThan(23.9 * 36e5)
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    await admin.query(`update ts_private.emergencies set release_at = now() where device_id = $1`, [id])
    expect(await stage(u, id)).toBe('open')
    expect((await api(u, 'reveal', { id })).code).toBe(keypad(passes[0]))
    expect((await one(u, id)).status).toBe('revealed')
    expect((await api(u, 'overview')).history[0]).toMatchObject({ doneDays: 0, endedEarlyAt: expect.any(String) })
    await received(mailOf(u), /Your code was opened/)
    const { rows } = await admin.query('select action from ts_private.audit where device_id = $1 order by id', [id])
    expect(rows.map((r) => r.action)).toEqual(['emergency_requested', 'emergency_confirmed', 'emergency_release', 'code_read'])
  })
  it('cannot be arranged in advance and kept', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'active')
    await api(u, 'emergency', { id, reason: 'other' })
    await api(u, 'emergency_confirm', { id, token: await token(u) })
    await admin.query(`update ts_private.emergencies set release_at = now() - interval '49 hours' where device_id = $1`, [id])
    expect(await stage(u, id)).toBeNull()
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
    expect(await code(api(u, 'emergency', { id, reason: 'other' }))).toBe('ok')
  })
  it('does not follow a device into its next commitment', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'active')
    await api(u, 'emergency', { id, reason: 'work' }); await api(u, 'emergency_confirm', { id, token: await token(u) })
    await admin.query(`update ts_private.emergencies set release_at = now() where device_id = $1`, [id])
    await expire(id); await api(u, 'extend', { id, days: 5 })
    expect(await stage(u, id)).toBeNull()
    expect(await code(api(u, 'reveal', { id }))).toBe('still_locked')
  })
  it('can be cancelled, and has a daily limit', async () => {
    const u = await person('annual'); const { id } = await upTo(u, 'active')
    for (let i = 0; i < 5; i++) { await api(u, 'emergency', { id, reason: 'work' }); await api(u, 'emergency_cancel', { id }) }
    expect(await stage(u, id)).toBeNull()
    expect(await code(api(u, 'emergency', { id, reason: 'work' }))).toBe('rate_limited')
  })
  it('lets an operator shorten the wait with a reason, but only after the owner confirmed', async () => {
    const u = await person('annual'), agent = await person(); const { id } = await upTo(u, 'active')
    await admin.query('insert into ts_private.operators values ($1)', [agent])
    await api(u, 'emergency', { id, reason: 'health' })
    const mine = async () => (await op(agent, 'overview')).emergencies.find((x: any) => x.email === mailOf(u))
    const e = await mine(); expect(e.state).toBe('confirm')
    expect(await code(op(agent, 'release', { id: e.id, body: 'Hospital app needed tonight' }))).toBe('wrong_state')
    await api(u, 'emergency_confirm', { id, token: await token(u) })
    expect(await code(op(agent, 'release', { id: e.id, body: 'ok' }))).toBe('invalid')
    await op(agent, 'release', { id: e.id, body: 'Hospital app needed tonight' })
    expect(await stage(u, id)).toBe('open')
    expect((await admin.query(`select actor, note from ts_private.audit where device_id = $1 and role = 'operator'`, [id])).rows).toEqual([{ actor: agent, note: 'Hospital app needed tonight' }])
  })
})

describe('split recovery password', () => {
  const half = 'ABCDEFGHIJKL2345'
  it('needs our half before it starts, and returns it with the code', async () => {
    const u = await person('annual'); const { id } = await device(u)
    await api(u, 'configure', { id, ...choices, recovery: 'solo' })
    expect(await code(api(u, 'share', { id, share: 'short' }))).toBe('invalid')
    await api(u, 'ready', { id }); await api(u, 'issue', { id }); await api(u, 'played', { id })
    expect(await code(api(u, 'activate', { id, confirmed: true }))).toBe('no_share')
    await api(u, 'share', { id, share: half })
    await api(u, 'activate', { id, confirmed: true })
    expect(await code(api(u, 'share', { id, share: half }))).toBe('wrong_state')
    expect(JSON.stringify(await api(u, 'overview'))).not.toContain(half)
    await expire(id)
    expect((await api(u, 'reveal', { id })).share).toBe(half)
  })
  it('is refused while its switch is off, and forgets its half when the choice changes', async () => {
    const u = await person('annual'); const { id } = await device(u)
    await api(u, 'configure', { id, ...choices, recovery: 'solo' }); await api(u, 'share', { id, share: half })
    const { rows: [{ share_id }] } = await admin.query('select share_id from ts_private.devices where id = $1', [id])
    await api(u, 'configure', { id, ...choices, recovery: 'own' })
    expect((await admin.query('select 1 from vault.secrets where id = $1', [share_id])).rowCount).toBe(0)
    const c = await admin.connect()
    try {
      await c.query('begin'); await c.query(`update ts_private.settings set value = 'off' where key = 'solo_lock'`)
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: u, role: 'authenticated' })])
      await expect(c.query(`select public.ts_api('configure', $1)`, [JSON.stringify({ id, ...choices, recovery: 'solo' })])).rejects.toMatchObject({ hint: 'invalid' })
    } finally { await c.query('rollback'); c.release(); }
  })
})
describe('sealed copy', () => {
  const round = (days: number) => Math.floor((Date.now() / 1000 + days * 86400 - 1692803367) / 3) + 1
  const text = 'x'.repeat(200)
  it('is kept only while it opens well after the commitment', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'issued')
    expect(await code(api(u, 'sealed', { id }))).toBe('not_found')
    await api(u, 'seal', { id, text, round: round(21) })
    expect(await code(api(await person('annual'), 'sealed', { id }))).toBe('not_found')
    await api(u, 'played', { id }); await api(u, 'activate', { id, confirmed: true })
    expect((await api(u, 'sealed', { id })).text).toBe(text)
    expect(await code(api(u, 'seal', { id, text, round: round(1) }))).toBe('wrong_state')
    await expire(id); await api(u, 'extend', { id, days: 30 })
    expect(await code(api(u, 'sealed', { id }))).toBe('not_found')
  })
  it('is dropped when setup was finished long after the code was made', async () => {
    const u = await person('annual')
    const { id } = await upTo(u, 'issued')
    await api(u, 'seal', { id, text, round: round(8) }); await api(u, 'played', { id }); await api(u, 'activate', { id, confirmed: true })
    expect(await code(api(u, 'sealed', { id }))).toBe('not_found')
  })
})
it('deleting an account takes its messages with it, and finishing takes the sealed copy', async () => {
  const u = await person('annual')
  const { id } = await upTo(u, 'issued')
  await api(u, 'seal', { id, text: 'x'.repeat(200), round: 99999999 }); await api(u, 'played', { id }); await api(u, 'activate', { id, confirmed: true })
  await api(u, 'support', { message: 'Please forget this message.' })
  await expire(id); await api(u, 'reveal', { id }); await api(u, 'complete', { id, confirmed: true }); await api(u, 'restart', { id })
  expect((await admin.query('select sealed, sealed_until, secret_id from ts_private.devices where id = $1', [id])).rows[0]).toEqual({ sealed: null, sealed_until: null, secret_id: null })
  await api(u, 'delete_account')
  expect((await admin.query('select 1 from ts_private.support_requests where email = $1', [`${u}@example.test`])).rowCount).toBe(0)
  expect((await admin.query('select 1 from ts_private.support_events where body = $1', ['Please forget this message.'])).rowCount).toBe(0)
})
