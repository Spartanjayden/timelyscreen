import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { admin } from './helpers'

// Replays the production upgrade over data made by the first version, then rolls everything back.
it('carries every earlier commitment over with its code and dates', async () => {
  const c = await admin.connect()
  try {
    await c.query('begin')
    await c.query('set local client_min_messages = error')
    await c.query('drop function if exists public.ts_api, public.ts_billing_webhook, public.ts_billing_ids, public.ts_contact, public.ts_operator, public.ts_offers; drop schema ts_private cascade')
    await c.query(readFileSync('supabase/migrations/20261223194705_single_use_voice_and_renewals.sql', 'utf8'))
    const user = randomUUID()
    await c.query(`insert into auth.users(id, email, aud, role, instance_id) values ($1, $2, 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000')`, [user, user + '@example.test'])
    const add = async (device: string, code: string, cols: Record<string, string>) => {
      const id = randomUUID()
      await c.query(`insert into ts_private.commitments(id, owner_id, device, days, secret_id${Object.keys(cols).map((k) => ', ' + k).join('')}) values ($1, $2, $3, 7, vault.create_secret($4)${Object.values(cols).map((v) => ', ' + v).join('')})`, [id, user, device, code])
      return id
    }
    const issued = `now() - interval '8 days'`
    const running = await add('My iPhone', '0123', { issued_at: issued, unlock_at: `now() + interval '3 days'` })
    const over = await add('An iPad', '4567', { issued_at: issued, unlock_at: `now() - interval '1 day'` })
    const half = await add('Phone', '0009', { issued_at: issued })
    const before = (await c.query('select id, unlock_at from ts_private.commitments order by id')).rows
    await c.query(readFileSync('supabase/migrations/20261224001130_commitment_engine.sql', 'utf8'))
    // A message sent through the released app, and its text, must survive the next upgrade.
    await c.query(`insert into ts_private.support_requests(user_id, email, message) values ($1, 'a@example.test', 'An earlier message')`, [user])
    await c.query(readFileSync('supabase/migrations/20261224070624_support_history_recovery.sql', 'utf8'))
    const terms = `select id, status, unlock_at, days, recovery, secret_id from ts_private.devices order by id`, agreed = (await c.query(terms)).rows
    await c.query(readFileSync('supabase/migrations/20261224204651_strict_commitment.sql', 'utf8'))
    expect((await c.query(terms)).rows).toEqual(agreed)
    const legacy = `select id, status, unlock_at, days, recovery, secret_id, rules, account_id from ts_private.devices order by id`
    await c.query(readFileSync('supabase/migrations/20261224232829_one_lockdown.sql', 'utf8'))
    expect((await c.query(terms)).rows).toEqual(agreed)
    expect((await c.query(legacy)).rows.every((r) => r.account_id === null)).toBe(true)
    expect((await c.query('select ts_private.offers() o')).rows[0].o).toEqual({ strict: [], lockdown: [], modes: false })
    // Nobody's way out changes under them, and Strict arrives switched off.
    expect((await c.query('select distinct rules from ts_private.devices')).rows).toEqual([{ rules: 1 }])
    expect((await c.query('select ts_private.strict_open() o')).rows[0].o).toEqual([])
    expect((await c.query('select id, unlock_at from ts_private.devices order by id')).rows).toEqual(before)
    expect((await c.query(`select e.body, r.status, r.reference like 'DX-%' ok from ts_private.support_requests r join ts_private.support_events e on e.ticket_id = r.id where r.user_id = $1`, [user])).rows).toEqual([{ body: 'An earlier message', status: 'open', ok: true }])
    expect((await c.query('select device_id from ts_private.history where owner_id = $1 order by 1', [user])).rows.map((r) => r.device_id)).toEqual([running, over].sort())
    // Upgrading must not email people about commitments that ended long ago.
    expect((await c.query('select end_notice_for = unlock_at told from ts_private.devices where id = $1', [over])).rows[0].told).toBe(true)
    const chosen = 'select id, restrictions from ts_private.devices order by id', had = (await c.query(chosen)).rows
    await c.query(readFileSync('supabase/migrations/20261226120000_porn_blocker.sql', 'utf8'))
    await c.query(readFileSync('supabase/migrations/20261226150000_any_length.sql', 'utf8'))
    expect((await c.query(chosen)).rows).toEqual(had); expect((await c.query(terms)).rows).toEqual(agreed)
    const state = async (id: string) => (await c.query(`select ts_private.status_of(d) status, d.kind, ts_private.read_code(d.secret_id) code from ts_private.devices d where id = $1`, [id])).rows[0]
    expect(await state(running)).toEqual({ status: 'active', kind: 'iphone', code: '0123' })
    expect(await state(over)).toEqual({ status: 'expired', kind: 'ipad', code: '4567' })
    expect(await state(half)).toEqual({ status: 'recovery_required', kind: 'iphone', code: '0009' })
  } finally {
    await c.query('rollback')
    c.release()
  }
})
