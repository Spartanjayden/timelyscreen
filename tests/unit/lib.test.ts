import { readdirSync, readFileSync } from 'node:fs'
import { timelockDecrypt } from 'tlock-js'
import { change } from '@/components/choices'
import { blocker } from '@/lib/draft'
import { questions, recommend } from '@/lib/shelved/assess'
import { daysIn, nextMilestone, totals } from '@/lib/history'
import { chain, seal, typed } from '@/lib/seal'
import { decode, encode, join, make } from '@/lib/split'
import index from '@/voice/clips.json'
import { compose } from '@/lib/audio'
import { paces } from '@/lib/pace'
import { answer, describe as inWords, fillers, sample, sums } from '@/lib/practice'
import { describe, expect, it } from 'vitest'
import { hostname, remaining, safePath } from '@/lib/format'
import { buildGuide, minutesText, passcodePath } from '@/lib/guide'
import { billed, dollars, plans } from '@/lib/plans'

const all = { web: true, sites: true, install: true, remove: true, account: true, limits: 45, schedule: ['22:00', '07:00'] as [string, string] }
describe('guide', () => {
  it.each(['iphone', 'ipad', 'mac'] as const)('is complete for %s in both versions', (kind) => {
    for (const os of ['27', '26'] as const) {
      const steps = buildGuide({ kind, os, restrictions: all })
      for (const s of steps) {
        expect(s.title && s.expect && s.help.length).toBeTruthy()
        if (s.screen && s.title !== 'Check that it works') expect(s.screen.rows.some((r) => r.tap), s.title).toBe(true)
      }
      // Each part ends with something the owner checks on the device.
      for (const name of new Set(steps.map((s) => s.section))) expect(steps.filter((s) => s.section === name).at(-1)!.confirm, name).toBeTruthy()
    }
  })
  it('uses the names each version shows', () => {
    const text = (os: '27' | '26') => JSON.stringify(buildGuide({ kind: 'iphone', os, restrictions: all }).map((s) => [s.title, s.path, s.screen]))
    expect(text('27')).toContain('Time Allowances'); expect(text('27')).not.toMatch(/App Limits|Downtime/)
    expect(text('26')).toContain('App Limits'); expect(text('26')).not.toMatch(/Time Allowances|Screen Time Schedule/)
    expect(passcodePath({ kind: 'iphone', os: '27' })).toContain('Passcode & Management')
    expect(passcodePath({ kind: 'iphone', os: '26' })).not.toContain('Passcode & Management')
  })
  it('covers only what was chosen', () => {
    const sections = (r: object) => [...new Set(buildGuide({ kind: 'iphone', os: '27', restrictions: r }).map((s) => s.section))]
    expect(sections({ limits: 30 })).toEqual(['Get ready', 'Limit app time'])
    expect(sections({ web: true })).toEqual(['Get ready', 'Your apps', 'Block websites'])
  })
  it('inverts quiet hours for version 27 windows', () => {
    const s = buildGuide({ kind: 'iphone', os: '27', restrictions: { schedule: ['22:00', '07:00'] } }).at(-1)!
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
  expect(plans.map(billed)).toEqual(['Billed every month', 'Billed US$90 every 6 months', 'Billed US$120 every year', 'One payment, no renewal'])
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
    if (/^([dmn]\d|l[A-Z]|x$)/.test(key)) expect(count / index.rate, key).toBeLessThan(paces.normal - 0.8)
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
  it('never asks for a tap on the sums that are only noise', () => {
    const script = readFileSync('scripts/build-voice.py', 'utf8').match(/FILLERS = \[(.*)\]/)![1]
    expect([...script.matchAll(/\((\d+), (-?\d+)\)/g)].map(([, a, b]) => `${a} ${+b > 0 ? '+' : '−'} ${Math.abs(+b)}`)).toEqual(fillers)
    fillers.forEach((_, i) => { expect(answer('n' + i)).toBe(''); expect(inWords('n' + i)).toMatch(/^Don’t tap/) })
    expect(typed(['d1', 'n3', 'd2', 'd3', 'n0', 'd4'])).toBe('1234')
  })
  it('always leaves the sample code on the keypad, and never submits early', () => {
    for (let i = 0; i < 3000; i++) {
      const s = sample(i % 2 === 0, i % 3 === 0)
      expect(s.passes).toHaveLength(i % 3 === 0 ? 3 : 2)
      for (const pass of s.passes) {
        let entry = ''
        pass.forEach((cue, n) => { const a = answer(cue); entry = a === 'x' ? entry.slice(0, -1) : entry + a; if (entry.length === 4) expect(n).toBe(pass.length - 1) })
        expect(entry).toBe(s.code)
      }
    }
  })
})
describe('the one setup', () => {
  const plain = blocker(false), reddit = blocker(true)
  it('always has the filter, no new apps and no account changes, and Reddit only when asked', () => {
    expect(plain).toEqual({ web: true, install: true, account: true }); expect(reddit).toEqual({ ...plain, reddit: true })
  })
  it.each(['27', '26'] as const)('has a step on version %s for everything it promises, and for nothing else', (os) => {
    for (const r of [plain, reddit]) {
      const steps = buildGuide({ kind: 'iphone', os, restrictions: r, rules: 3 }), text = JSON.stringify(steps)
      expect([...new Set(steps.map((s) => s.section))]).toEqual(['Get ready', 'Your apps', 'Block websites', 'Lock the App Store', 'Lock account changes'])
      expect(steps.find((s) => s.title === 'Choose Limit Adult Websites')!.confirm).toBe('Limit Adult Websites is ticked.')
      expect(steps.map((s) => s.title)).toEqual(expect.arrayContaining(['Delete other browsers', 'Check that it works', `Set Installing Apps to ${os === '27' ? 'Blocked' : 'Don’t Allow'}`, 'Set Account Changes to Don’t Allow']))
      expect(/reddit/i.test(text)).toBe(r === reddit)
      expect(text).toContain('Do the same with VPN apps')
      expect(steps.map((s) => s.title + s.detail + s.why + s.expect + s.confirm).join()).not.toMatch(/downtime|daily limit|time allowance|schedule|social media|app limit/i)
      if (r === reddit) { expect(steps.find((s) => s.title === 'Block Reddit and a test website')!.detail).toContain('reddit.com'); expect(steps.find((s) => s.title === 'Check that it works')!.confirm).toBe('Safari blocked example.org and reddit.com.') }
    }
  })
})
describe('the shelved setup questions still work', () => {
  it('explains every choice and stays editable', () => {
    const p = recommend({ limit: ['adult'], block: ['reddit', 'x'], devices: ['iphone', 'mac'], when: 'night', features: ['remove'], length: '30' })
    expect(p).toMatchObject({ kind: 'iphone', days: 30, sites: ['reddit.com', 'x.com', 'twitter.com'], restrictions: { web: true, sites: true, install: true, schedule: ['23:00', '07:00'], account: true, remove: true } })
    expect(p.reasons.every((r) => r.title && r.why)).toBe(true)
  })
  it('turns on only what was asked for, plus what every lockdown blocks', () => {
    expect(recommend({ limit: ['social'], when: 'never' }).restrictions).toEqual({ install: true, account: true, limits: 30 })
    expect(recommend({ limit: ['night'], when: 'never' }).restrictions).toEqual({ install: true, account: true })
    expect(recommend({ limit: ['night'] }).restrictions).toEqual({ install: true, account: true, schedule: ['23:00', '07:00'] })
    expect(recommend({ limit: ['sites'] }).restrictions).toEqual({ web: true, sites: true, install: true, account: true })
    expect(recommend({ limit: ['sites'] }).reasons[0].why).toMatch(/Apple keeps its list of blocked sites under this filter/)
  })
  it('asks for preferences, never for behaviour or feelings', () => {
    expect(questions.map((q) => q.ask + q.note + q.options.join()).join()).not.toMatch(/wrong|hardest|usually|tried|stress|bored|alone\b|quit|porn|adult site/i)
  })
  it('gives something sensible when everything is skipped', () => {
    expect(recommend({})).toMatchObject({ kind: 'iphone', days: 7, sites: [], restrictions: { web: true, install: true, account: true } })
  })
  it('never asks which weaker setup they would like', () => {
    expect(questions).toHaveLength(6)
    expect(JSON.stringify(questions) + JSON.stringify(recommend({}))).not.toMatch(/recovery|Standard|Accountability|Strict\b|trust/)
  })
  it('never scores or diagnoses anyone', () => {
    const all = JSON.stringify(questions) + JSON.stringify(recommend(Object.fromEntries(questions.map((q) => [q.key, q.many ? q.options.map((o) => o[0]) : q.options[0][0]]))))
    expect(all).not.toMatch(/addict|score|severity|sever|%|scientific|proven|dopamine|shame/i)
  })
})
it('starts a lockdown’s guide with a passcode that is no secret, and changes it at the end', () => {
  for (const kind of ['iphone', 'ipad', 'mac'] as const) for (const os of ['27', '26'] as const) {
    const steps = buildGuide({ kind, os, restrictions: all, rules: 3 }), old = buildGuide({ kind, os, restrictions: all, rules: 2 })
    expect(steps[1].title).toBe('Set a temporary passcode: 1234'); expect(steps).toHaveLength(old.length)
    expect(JSON.stringify(steps)).not.toMatch(/commitment/); expect(JSON.stringify(old)).not.toContain('1234')
    expect(passcodePath({ kind, os, rules: 3 }).at(-1)).toBe('Change Screen Time Passcode')
    expect(passcodePath({ kind, os, rules: 2 }).at(-1)).toBe('Lock Screen Time Settings')
  }
})
it('drops the website list with the website filter', () => {
  expect(change({ web: true, sites: true, install: true }, 'web', false)).toEqual({ install: true })
  expect(change({ install: true }, 'limits', 30)).toEqual({ install: true, limits: 30 })
})
it('guides through apps by name, with a reason for each protective step', () => {
  const steps = buildGuide({ kind: 'iphone', os: '27', restrictions: all })
  expect(steps.find((s) => s.title.startsWith('Delete the apps'))!.detail).toMatch(/other browsers and social apps/)
  expect(steps.findIndex((s) => s.title.startsWith('Install what'))).toBeLessThan(steps.findIndex((s) => s.title.startsWith('Set Installing')))
  expect(steps.filter((s) => s.why).length).toBeGreaterThanOrEqual(7)
})
it('splits a recovery password so that neither half says anything alone', () => {
  const seen = new Set<string>()
  for (let i = 0; i < 200; i++) {
    const p = make()
    expect(p.ours).toMatch(/^[A-Z2-7]{16}$/); expect(p.password).toMatch(/^Dx7(-[a-z2-7]{4}){4}$/)
    expect(join(p.mine, p.ours)).toBe(p.password); expect(join(p.mine.toLowerCase().replaceAll('-', ' '), p.ours)).toBe(p.password)
    expect(join(p.mine.slice(0, -2), p.ours)).toBeNull(); expect(p.password.toUpperCase()).not.toContain(p.mine.slice(0, 9))
    seen.add(p.password)
  }
  expect(seen.size).toBe(200)
  expect(decode(encode(Uint8Array.from([0, 255, 7, 128, 9])))).toEqual(Uint8Array.from([0, 255, 7, 128, 9]))
})
it('counts committed days without claiming anything about them', () => {
  const day = 864e5, now = Date.parse('2026-12-24T12:00:00Z'), at = (d: number) => new Date(now + d * day).toISOString()
  const base = { device: 'x', kind: 'iphone' as const, extensions: 0, endedEarlyAt: null }
  const done = { ...base, id: '1', startedAt: at(-30), endsAt: at(-9), days: 21, doneDays: 21 }
  const running = { ...base, id: '2', startedAt: at(-3.5), endsAt: at(3.5), days: 7, doneDays: 0 }
  const early = { ...base, id: '3', startedAt: at(-20), endsAt: at(10), days: 30, doneDays: 0, endedEarlyAt: at(-15) }
  const extended = { ...base, id: '4', startedAt: at(-9), endsAt: at(5), days: 21, doneDays: 7, extensions: 1 }
  expect([done, running, early, extended].map((p) => daysIn(p, now))).toEqual([21, 3, 5, 16])
  expect(totals([done, running, early], now)).toEqual({ committed: 29, longest: 21, running: 1 })
  expect(nextMilestone(at(-11), at(19), now)).toEqual({ days: 14, at: at(3) })
  expect(nextMilestone(at(-0.5), at(0.5), now)).toBeNull()
})
it('seals a copy that opens with the public round, and with nothing else', async () => {
  // Round 1,000,000 of the public drand quicknet chain.
  const beacon = JSON.parse(readFileSync('tests/unit/drand-round.json', 'utf8'))
  const { text, round } = await seal('0407', (chain.genesis_time + (beacon.round - 1) * chain.period) * 1000)
  expect(round).toBe(beacon.round); expect(text).not.toContain('0407')
  const client = (b: object) => ({ options: { disableBeaconVerification: false, noCache: true }, chain: () => ({ baseUrl: '', info: async () => chain }), get: async () => b, latest: async () => b }) as never
  expect((await timelockDecrypt(text, client(beacon))).toString()).toBe('Your Screen Time passcode is 0407')
  const both = await seal('0407', (chain.genesis_time + (beacon.round - 1) * chain.period) * 1000, 'Dx7-test')
  expect(both.text).not.toContain('Dx7'); expect((await timelockDecrypt(both.text, client(beacon))).toString()).toBe('Your Screen Time passcode is 0407\nThe password of your second Apple Account is Dx7-test')
  const later = await seal('0407', Date.now() + 864e5)
  await expect(timelockDecrypt(later.text, client(beacon))).rejects.toThrow()
}, 20_000)
it('names nothing after the old brand', () => {
  const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? files(d + '/' + f.name) : [d + '/' + f.name])
  for (const f of ['app', 'components', 'lib', 'supabase/templates'].flatMap(files).filter((f) => /\.(tsx?|css|html|txt|svg)$/.test(f))) expect(readFileSync(f, 'utf8'), f).not.toContain('TimelyScreen')
})
