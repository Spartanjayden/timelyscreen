import { readFileSync } from 'node:fs'
import index from '@/voice/clips.json'
import { compose } from '@/lib/audio'
import { paces } from '@/lib/pace'
import { answer, sample, sums } from '@/lib/practice'
import { describe, expect, it } from 'vitest'
import { hostname, remaining, safePath } from '@/lib/format'
import { buildGuide, minutesText, passcodePath } from '@/lib/guide'
import { billed, dollars, plans } from '@/lib/plans'

const all = { web: true, sites: true, install: true, remove: true, account: true, limits: 45, schedule: ['22:00', '07:00'] as [string, string] }
describe('guide', () => {
  it.each(['iphone', 'ipad', 'mac'] as const)('is complete for %s in both versions', (kind) => {
    for (const os of ['27', '26'] as const) {
      const steps = buildGuide({ kind, os, restrictions: all, recovery: 'own' })
      for (const s of steps) {
        expect(s.title && s.expect && s.help.length).toBeTruthy()
        if (s.screen && s.title !== 'Check that it works') expect(s.screen.rows.some((r) => r.tap), s.title).toBe(true)
      }
      // Each part ends with something the owner checks on the device.
      for (const name of new Set(steps.map((s) => s.section))) expect(steps.filter((s) => s.section === name).at(-1)!.confirm, name).toBeTruthy()
    }
  })
  it('uses the names each version shows', () => {
    const text = (os: '27' | '26') => JSON.stringify(buildGuide({ kind: 'iphone', os, restrictions: all, recovery: 'own' }).map((s) => [s.title, s.path, s.screen]))
    expect(text('27')).toContain('Time Allowances'); expect(text('27')).not.toMatch(/App Limits|Downtime/)
    expect(text('26')).toContain('App Limits'); expect(text('26')).not.toMatch(/Time Allowances|Screen Time Schedule/)
    expect(passcodePath({ kind: 'iphone', os: '27' })).toContain('Passcode & Management')
    expect(passcodePath({ kind: 'iphone', os: '26' })).not.toContain('Passcode & Management')
  })
  it('covers only what was chosen', () => {
    const sections = (r: object) => [...new Set(buildGuide({ kind: 'iphone', os: '27', restrictions: r, recovery: 'own' }).map((s) => s.section))]
    expect(sections({ limits: 30 })).toEqual(['Get ready', 'Limit app time'])
    expect(sections({ web: true })).toEqual(['Get ready', 'Remove apps', 'Block websites'])
  })
  it('inverts quiet hours for version 27 windows', () => {
    const s = buildGuide({ kind: 'iphone', os: '27', restrictions: { schedule: ['22:00', '07:00'] }, recovery: 'own' }).at(-1)!
    expect(s.screen!.rows.slice(0, 2).map((r) => r.value)).toEqual(['7:00 AM', '10:00 PM'])
  })
})
it('counts down without reaching zero early', () => {
  expect(remaining(86400000 + 3661000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 })
  expect(remaining(1).seconds).toBe(1); expect(remaining(-5).seconds).toBe(0)
})
it('reads website addresses', () => {
  expect(hostname('https://www.Example.org/a?b')).toBe('example.org')
  expect(hostname('old.reddit.com')).toBe('old.reddit.com')
  for (const bad of ['', 'x', 'javascript:alert(1)', 'http://a:b@example.org', '127.0.0.1', 'a b.com']) expect(hostname(bad), bad).toBeNull()
})
it('only follows same-site paths after sign-in', () => {
  expect(safePath('/devices/1?x=2')).toBe('/devices/1?x=2')
  for (const bad of ['//evil.test', 'https://evil.test', '/\\evil.test', null, '/a\nb']) expect(safePath(bad)).toBe('/dashboard')
})
it('describes prices', () => {
  expect(plans.map(billed)).toEqual(['Billed every month', '$90 billed every 6 months', '$120 billed every year', 'One payment'])
  expect(dollars(1999)).toBe('$19.99'); expect(minutesText(90)).toBe('1 hr 30 min')
})
it('puts the countdown and both sequences in one recording', async () => {
  const passes = [['d4', 'x'], ['m0a', 'lH']]
  const { wav, secondAt, length } = await compose(passes, 'normal', 20)
  const plain = await compose(passes, 'normal')
  expect(wav.toString('latin1', 0, 4)).toBe('RIFF')
  expect(wav.readUInt32LE(40)).toBe(wav.length - 44)
  expect((wav.length - 44) / 32000).toBeCloseTo(length, 3)
  expect(secondAt - plain.secondAt).toBeCloseTo(20, 5)
  expect((await compose(passes, 'slow', 20)).length).toBeGreaterThan(length)
})
it('never runs one spoken instruction into the next', () => {
  for (const [key, [, count]] of Object.entries(index.clips as unknown as Record<string, [number, number]>))
    if (/^([dm]\d|l[A-Z]|x$)/.test(key)) expect(count / index.rate, key).toBeLessThan(paces.normal - 0.8)
})
describe('practice', () => {
  it('describes the same sums that were recorded', () => {
    const script = readFileSync('scripts/build-voice.py', 'utf8')
    expect(script).toContain('for k in (1, 3)')
    for (let d = 0; d < 10; d++) {
      expect(sums(d).length, String(d)).toBe(Object.keys(index.clips).filter((k) => new RegExp(`^m${d}[a-d]$`).test(k)).length)
      for (const s of sums(d)) { const [a, op, b] = s.split(' '); expect(op === '+' ? +a + +b : +a - +b, s).toBe(d) }
    }
  })
  it('always leaves the sample code on the keypad, and never submits early', () => {
    for (let i = 0; i < 3000; i++) {
      const s = sample(i % 2 === 0)
      for (const pass of s.passes) {
        let entry = ''
        pass.forEach((cue, n) => { const a = answer(cue); entry = a === 'x' ? entry.slice(0, -1) : entry + a; if (entry.length === 4) expect(n).toBe(pass.length - 1) })
        expect(entry).toBe(s.code)
      }
    }
  })
})
