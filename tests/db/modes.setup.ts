import pg from 'pg'

// Most tests are about commitments made with the earlier modes, which must keep working. New ones are
// off for customers, so they are switched on here, for the local database only.
export default async function () {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
  if (!/@(127\.0\.0\.1|localhost):/.test(url)) throw new Error('Database tests run against a local database only.')
  const set = async (v: string) => { const c = new pg.Client(url); await c.connect(); await c.query(`update ts_private.settings set value = $1 where key = 'modes'`, [v]); await c.end() }
  await set('on')
  return () => set('off')
}
