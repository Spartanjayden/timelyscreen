import { createHmac, randomUUID } from 'node:crypto'
import pg from 'pg'

// The local stack only. These tests move clocks and create users, so they refuse anything else.
const url = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
if (!/@(127\.0\.0\.1|localhost):/.test(url)) throw new Error('Database tests run against a local database only.')
export const admin = new pg.Pool({ connectionString: url, max: 12 })
export const WEBHOOK_SECRET = 'whsec_local_test_only'

export async function configureWebhook() {
  await admin.query(
    `select vault.create_secret($1, 'stripe_webhook_secret') where not exists (select 1 from vault.secrets where name = 'stripe_webhook_secret')`,
    [WEBHOOK_SECRET],
  )
}

/** Runs one call exactly as the API does: as the signed-in role with that user's claims. */
export async function call(user: string | null, sql: string, params: unknown[] = []) {
  const c = await admin.connect()
  try {
    await c.query('begin')
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(user ? { sub: user, role: 'authenticated' } : {})])
    await c.query(`set local role ${user ? 'authenticated' : 'anon'}`)
    const { rows } = await c.query(sql, params)
    await c.query('commit')
    return Object.values(rows[0] ?? {})[0] as any
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
export const api = (user: string | null, op: string, args: object = {}) =>
  call(user, 'select public.ts_api($1, $2)', [op, JSON.stringify(args)])
export const code = (p: Promise<unknown>) => p.then(() => 'ok', (e) => (e.code === 'P0001' ? e.hint : e.code))

export async function person(plan?: string, until = '30 days') {
  const id = randomUUID()
  await admin.query(
    `insert into auth.users(id, email, aud, role, instance_id) values ($1, $2, 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000')`,
    [id, `${id}@example.test`],
  )
  if (plan) await admin.query(`select ts_private.grant_access($1, $2, now() + $3::interval)`, [`${id}@example.test`, plan, until])
  return id
}
export const device = (u: string, extra = {}) => api(u, 'create', { name: 'My iPhone', kind: 'iphone', os: '27', ...extra })
export const choices = { days: 7, recovery: 'own', restrictions: { web: true }, terms: true }

export async function upTo(u: string, stage: 'ready' | 'issued' | 'awaiting' | 'active' | 'expired', extra = {}) {
  const d = await device(u, extra)
  const id = d.id as string
  await api(u, 'configure', { id, ...choices })
  await api(u, 'ready', { id })
  let passes: string[][] = []
  if (stage !== 'ready') passes = (await api(u, 'issue', { id })).passes
  if (['awaiting', 'active', 'expired'].includes(stage)) await api(u, 'played', { id })
  if (['active', 'expired'].includes(stage)) await api(u, 'activate', { id, confirmed: true })
  if (stage === 'expired') await expire(id)
  return { id, passes }
}
/** Moves the end date into the past, directly in the isolated test database. */
export const expire = (id: string) => admin.query(`update ts_private.devices set unlock_at = now() - interval '1 second' where id = $1`, [id])

const pad = ['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ']
export const digitOf = (cue: string) => (cue[0] === 'l' ? String(pad.findIndex((k) => k.includes(cue[1])) + 2) : cue[1])
/** Types instructions into a model of Apple's keypad, which submits on the fourth digit. */
export function keypad(cues: string[]) {
  let entry = ''
  cues.forEach((cue, i) => {
    if (cue[0] === 'n') return // a sum that must not be tapped
    if (cue === 'x') {
      if (!entry) throw new Error('Delete on an empty keypad')
      entry = entry.slice(0, -1)
    } else entry += digitOf(cue)
    if (entry.length === 4 && i < cues.length - 1) throw new Error('Submitted too early')
  })
  if (entry.length !== 4) throw new Error('Incomplete')
  return entry
}

export async function stripe(event: object, { secret = WEBHOOK_SECRET, t = Math.floor(Date.now() / 1000), body = JSON.stringify(event) } = {}) {
  const v1 = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')
  return call(null, 'select public.ts_billing_webhook($1, $2)', [body, `t=${t},v1=${v1}`])
}
let clock = Math.floor(Date.now() / 1000)
export const subscription = (user: string, over: Record<string, any> = {}, plan = 'monthly') => ({
  id: 'evt_' + randomUUID(), type: over.type ?? 'customer.subscription.updated', created: over.created ?? ++clock,
  data: { object: {
    id: over.id ?? 'sub_' + user, customer: 'cus_' + user, status: over.status ?? 'active', metadata: { user_id: user },
    cancel_at_period_end: over.cancel ?? false, cancel_at: null,
    items: { data: [{ price: { lookup_key: 'timelyscreen_' + plan }, current_period_end: over.end ?? Math.floor(Date.now() / 1000) + 2592000 }] },
  } },
})
