import { afterAll, expect, it } from 'vitest'
import { instructions } from '@/lib/practice'
import { admin } from './helpers'

afterAll(() => admin.end())
/** What makes a sequence easy or hard to follow. */
function shape(cues: string[]) {
  const text = cues.join(' ')
  return { length: cues.length, deletes: cues.filter((c) => c === 'x').length, doubles: +/x x/.test(text), letters: cues.filter((c) => c[0] === 'l').length, sums: cues.filter((c) => c[0] === 'm').length, plain: cues.filter((c) => c[0] === 'd').length }
}
// Issue 1 of the audit: practice had fewer decoys, no double deletions and another mix of clues.
it.each([true, false])('practice is as hard as the real instructions (letters: %s)', async (letters) => {
  const n = 12000
  const { rows } = await admin.query(`select ts_private.instructions(lpad(ts_private.rnd(10000)::text, 4, '0'), $1) cues from generate_series(1, $2::int)`, [letters, n])
  const real = rows.map((r) => shape(r.cues))
  const mine = Array.from({ length: n }, () => shape(instructions(Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)), letters)))
  for (const k of Object.keys(real[0]) as (keyof ReturnType<typeof shape>)[]) {
    const mean = (l: typeof real) => l.reduce((a, x) => a + x[k], 0) / n
    expect(Math.abs(mean(mine) - mean(real)), `${k}: ${mean(mine)} here, ${mean(real)} there`).toBeLessThan(0.08)
    expect([Math.min(...mine.map((x) => x[k])), k]).toEqual([Math.min(...real.map((x) => x[k])), k])
  }
  expect(mine.every((x) => x.length === 10 && x.deletes === 3)).toBe(true)
  expect(mine.some((x) => x.doubles)).toBe(true)
})
