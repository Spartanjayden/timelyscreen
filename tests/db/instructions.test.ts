import { readFileSync } from 'node:fs'
import { afterAll, expect, it } from 'vitest'
import { admin, keypad } from './helpers'

afterAll(() => admin.end())
const clips = JSON.parse(readFileSync('voice/clips.json', 'utf8')).clips

// Every possible code, several random sequences each, for keypads with and without letters.
it.concurrent.each([0, 2500, 5000, 7500])('all codes from %i enter correctly', async (from) => {
  const { rows } = await admin.query(
    `select lpad(n::text,4,'0') pin, letters, ts_private.instructions(lpad(n::text,4,'0'), letters) cues
     from generate_series($1::int, $1::int + 2499) n, unnest(array[true,true,false]) letters`, [from])
  expect(rows).toHaveLength(7500)
  for (const { pin, letters, cues } of rows) {
    if (keypad(cues) !== pin) throw new Error('Wrong code for ' + pin)
    if (cues.length !== 10) throw new Error('Uneven length')
    for (const c of cues) if (!clips[c]) throw new Error('No recording for ' + c)
    if (!letters && cues.some((c: string) => c[0] === 'l')) throw new Error('Letter on a Mac')
  }
})
it('generates evenly distributed digits', async () => {
  const { rows } = await admin.query(`select ts_private.rnd(10) d, count(*)::int n from generate_series(1,20000) group by 1`)
  expect(rows).toHaveLength(10)
  // Five standard deviations either side of 2,000.
  for (const { n } of rows) expect(Math.abs(n - 2000)).toBeLessThan(212)
})
