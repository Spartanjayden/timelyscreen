import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import pg from 'pg'
import { keypad } from '../db/helpers'
import { paces } from '../../lib/pace'

export const db = new pg.Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres', max: 4 })
export const address = () => `e2e-${randomUUID().slice(0, 12)}@example.test`
export const password = 'correct horse battery'

const index = JSON.parse(readFileSync('voice/clips.json', 'utf8')) as { rate: number; clips: Record<string, [number, number]> }
const voice = readFileSync('voice/clips.pcm')
const clip = (k: string) => voice.subarray(index.clips[k][0] * 2, (index.clips[k][0] + index.clips[k][1]) * 2)
const cues = Object.keys(index.clips).filter((k) => k === 'x' || k.length > 1 && /^[dmln][0-9A-Z]/.test(k))

/** Listens to the recording the browser received and types it into a model of Apple's keypad. */
export function listen(wav: Buffer, head: Record<string, string>, slow = false, check = false) {
  const pcm = wav.subarray(44), gap = paces[slow ? 'slow' : 'normal']
  const seconds = (k: string) => index.clips[k][1] / index.rate
  const hear = (from: number) => Array.from({ length: 12 }, (_, i) => {
    const at = Math.round((from + i * gap) * index.rate) * 2
    const found = cues.filter((k) => { const c = clip(k); return [-2, 0, 2].some((o) => pcm.subarray(at + o, at + o + c.length).equals(c)) })
    if (found.length !== 1) throw new Error(`Heard ${found.length} instructions at ${at}`)
    return found[0]
  })
  if (check) return { code: keypad(hear(+head['x-lead'] + seconds('proof') + 0.6)), again: '', first: [] as string[], second: [] as string[] }
  const first = hear(+head['x-lead'] + seconds('first') + 0.6), second = hear(+head['x-second-at'] + seconds('second') + 0.6)
  return { code: keypad(first), again: keypad(second), first, second }
}

export async function mail(to: string, subject: RegExp) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch('http://127.0.0.1:54324/api/v1/search?query=' + encodeURIComponent('to:' + to))).json()
    const m = messages.find((x: { Subject: string }) => subject.test(x.Subject))
    if (m) {
      const { HTML } = await (await fetch('http://127.0.0.1:54324/api/v1/message/' + m.ID)).json()
      return (HTML as string).match(/href="([^"]*\/auth\/confirm[^"]*)"/)![1].replaceAll('&amp;', '&')
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('No email arrived for ' + to)
}
export async function signIn(page: Page, email: string, pass = password) {
  await page.goto('/login')
  await page.getByLabel('Email').first().fill(email)
  await page.getByLabel('Password', { exact: true }).fill(pass)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
/** A confirmed account made through the auth API, for tests that are not about signing up. */
export async function member(page: Page, plan: string | null = 'annual') {
  const email = address()
  const r = await fetch('http://127.0.0.1:54321/auth/v1/signup', { method: 'POST', headers: { apikey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  if (!r.ok) throw new Error(await r.text())
  await db.query('update auth.users set email_confirmed_at = now() where email = $1', [email])
  if (plan) await db.query(`select ts_private.grant_access($1, $2, now() + interval '60 days')`, [email, plan])
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Your devices' })).toBeVisible()
  return email
}
export async function addDevice(page: Page, name: string, kind = 'iPhone', os = '27 or later') {
  await page.goto('/devices/new')
  await page.getByText(kind, { exact: true }).click()
  await page.getByText(os, { exact: true }).click()
  await page.getByLabel(/^Name/).fill(name)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: `What do you want to restrict on ${name}?` })).toBeVisible()
  return page.url().split('/').pop()!
}
export async function choose(page: Page, { days = '1 day', partner = false } = {}) {
  const next = page.getByRole('button', { name: 'Continue' })
  await next.click()
  await page.getByRole('button', { name: days, exact: true }).click()
  await next.click()
  await page.getByRole('radio', { name: partner ? 'Accountability' : 'Standard' }).check()
  await next.click()
  await page.getByRole('checkbox', { name: /This is my own device/ }).check()
  await page.getByRole('button', { name: 'Start setting up' }).click()
}
export async function walkGuide(page: Page) {
  const seen: string[] = []
  const heading = page.getByRole('heading', { level: 1 })
  await expect(page.getByText(/part 1 of/)).toBeVisible()
  for (let i = 0; i < 40; i++) {
    const title = (await heading.textContent())!
    seen.push(title)
    const box = page.getByRole('main').getByRole('checkbox')
    if (await box.count()) await box.check()
    const last = page.getByRole('button', { name: 'Continue to the passcode' })
    if (await last.count()) { await last.click(); break }
    await page.getByRole('button', { name: /^(Done, next|Continue)$/ }).click()
    await expect(heading).not.toHaveText(title)
  }
  await expect(page.getByRole('heading', { name: 'Check your sound' })).toBeVisible()
  return seen
}
/** Follows the practice voice from its caption, one key per instruction. */
export async function practise(page: Page, ending: false | true | string = false) {
  const wrong = ending === true
  await page.getByRole('button', { name: /^(Start practice|Practice again)$/ }).click()
  const over = page.getByRole('heading', { name: ending === true ? 'That one went off track.' : ending || /^You got it/ })
  const key = (t: string) => {
    if (t.startsWith('Don’t tap')) return null
    if (t.includes('delete')) return 'Backspace'
    let m = t.match(/^Tap (\d)\./); if (m) return m[1]
    m = t.match(/with ([A-Z]),/); if (m) return String(['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'].findIndex((k) => k.includes(m![1])) + 2)
    m = t.match(/(\d+) ([+−]) (\d+)/); if (m) return String(m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3])
    return null
  }
  let last = ''
  const end = Date.now() + 240_000
  while (Date.now() < end && !(await over.isVisible())) {
    const now = await page.evaluate(() => { const c = document.querySelector('.cue'); return c ? c.textContent + '|' + c.getAttribute('data-n') : '' })
    const text = now.split('|')[0]
    if (text && now !== last) { last = now; const k = key(text); if (k && !wrong) await page.keyboard.press(k) }
    await page.waitForTimeout(100)
  }
  await expect(over).toBeVisible()
}
/** Leaves the practice step: by doing it, by skipping it once it is known, or with a helper. */
export async function passPractice(page: Page, real = false) {
  await expect(page.getByRole('heading', { name: /ractice/ }).first()).toBeVisible()
  if (real) { await practise(page); await page.getByRole('button', { name: 'Continue', exact: true }).click(); return }
  const skip = page.getByRole('button', { name: 'Skip practice' })
  if (await skip.count()) return skip.click()
  await page.getByText('This is hard for me to do').click()
  await page.getByRole('checkbox', { name: /Someone is here to help/ }).check()
  await page.getByRole('button', { name: 'Continue with a helper' }).click()
}
/** Runs the real passcode step. `fast` jumps the player ahead from outside, as the app has no such shortcut. */
export async function hearPasscode(page: Page, { fast = true, finish = true, practice = false, title = /last checks/i } = {}) {
  await page.getByRole('button', { name: 'Play test sound' }).click()
  await page.getByRole('button', { name: 'Yes, clearly' }).click()
  await passPractice(page, practice)
  await page.getByText('20 seconds', { exact: true }).click()
  const reply = page.waitForResponse('**/instructions?*')
  await page.getByRole('button', { name: /Start the 20 second/ }).click()
  const r = await reply
  const heard = listen(await r.body(), r.headers())
  await expect(page.getByRole('heading', { name: /Open the passcode screen/ })).toBeVisible()
  if (finish) {
    if (fast) await skipTo(page, 1)
    await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 180_000 })
  }
  return heard
}
/** Jumps near the end once the player is really running: one that is still starting would lose the jump. */
export const skipTo = (page: Page, left: number) => expect.poll(() => page.locator('audio').evaluate((a: HTMLAudioElement, left) => {
  if (a.currentTime > 0.2 && a.currentTime < a.duration - left - 1) a.currentTime = a.duration - left
  return !a.getAttribute('src') || a.currentTime >= a.duration - left - 1
}, left), { timeout: 30_000 }).toBe(true)
export async function startCommitment(page: Page) {
  await expect(page.getByRole('heading', { name: /last checks/i })).toBeVisible()
  for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
  await page.getByRole('button', { name: /^Start my/ }).click()
  await expect(page.getByRole('heading', { name: 'Your commitment is running' })).toBeVisible()
}
/** Moves the end date in the isolated local database. Nothing in the app can do this. */
export const endNow = (id: string) => db.query(`update ts_private.devices set unlock_at = now() - interval '1 second' where id = $1`, [id])
export async function readCode(page: Page) {
  await page.getByRole('button', { name: 'Show the passcode' }).click()
  return page.getByTestId('code').textContent()
}
