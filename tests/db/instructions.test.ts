import { readFileSync } from 'node:fs'
import { afterAll, expect, it } from 'vitest'
import { admin, digitOf, keypad } from './helpers'

afterAll(() => admin.end())
const clips = JSON.parse(readFileSync('voice/clips.json', 'utf8')).clips

// Every possible code, several random sequences each, for keypads with and without letters.
it.concurrent.each([0, 2500, 5000, 7500])('all codes from %i enter correctly', async (from) => {
  const { rows } = await admin.query(
    `select lpad(n::text,4,'0') pin, letters, ts_private.instructions(lpad(n::text,4,'0'), letters) cues, ts_private.script(lpad(n::text,4,'0'), letters, 2) passes
     from generate_series($1::int, $1::int + 2499) n, unnest(array[true,true,false]) letters`, [from])
  expect(rows).toHaveLength(7500)
  for (const { pin, letters, cues: before, passes } of rows) for (const cues of [before, ...passes]) {
    if (keypad(cues) !== pin) throw new Error('Wrong code for ' + pin)
    if (cues.length !== (cues === before ? 10 : 12)) throw new Error('Uneven length')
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
/** Which instruction types the four real digits. The rest are noise. */
function real(cues: string[]) {
  let kept: number[] = []
  cues.forEach((c, i) => { if (c === 'x') kept = kept.slice(0, -1); else if (c[0] !== 'n') kept.push(i) })
  return kept
}
// The first version always spoke the last two digits back to back, in both passes. Half the code stood out.
it('gives no digit away by its place, over 20,000 setups', async () => {
  const n = 20000
  const { rows } = await admin.query(`select ts_private.script(lpad(ts_private.rnd(10000)::text, 4, '0'), true, 2) p from generate_series(1, $1::int)`, [n])
  const touching = [0, 0, 0], plain = [0, 0, 0, 0]
  let sameKind = 0, same = 0
  for (const { p } of rows) {
    const at = p.map(real) as number[][]
    p.forEach((cues: string[], t: number) => {
      for (let i = 0; i < 3; i++) if (at[t][i + 1] === at[t][i] + 1) touching[i]++
      at[t].forEach((k, i) => { if (cues[k][0] === 'd') plain[i]++ })
      if (cues[at[t][3] - 1][0] !== 'n') throw new Error('Nothing between the last two digits')
    })
    for (let i = 0; i < 4; i++) {
      const [a, b] = [p[0][at[0][i]], p[1][at[1][i]]]
      if (a === b) same++
      if (a[0] === b[0] && +digitOf(a) >= 2) sameKind++
    }
  }
  expect(touching[2]).toBe(0); expect(same).toBe(0); expect(sameKind).toBe(0)
  for (const t of touching.slice(0, 2)) expect(t / (2 * n)).toBeLessThan(0.25)
  // No digit is spoken plainly more often than the others.
  expect(Math.max(...plain) / Math.min(...plain)).toBeLessThan(1.1)
})
