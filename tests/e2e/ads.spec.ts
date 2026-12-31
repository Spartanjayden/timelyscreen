import { createHash } from 'node:crypto'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { addDevice, address, db, mail, member, password } from './helpers'

// Meta is replaced by a stand-in for the server events and by a recorder for its script. Meta itself is never contacted.
type Sent = { path: string; data: [{ event_name: string; event_id: string; event_source_url: string; user_data: Record<string, unknown>; custom_data?: object }] }
const sent = async () => (await (await fetch('http://127.0.0.1:3199/ads')).json() as Sent[]).map((s) => ({ ...s.data[0], path: s.path }))
const hash = (v: string) => createHash('sha256').update(v).digest('hex')
const scripted = (page: Page) => page.evaluate(() => (window as unknown as { seen?: unknown[][] }).seen ?? [])
async function record(context: BrowserContext, headers: Record<string, string> = {}) {
  let loads = 0
  await context.route('https://connect.facebook.net/**', (r) => { loads++; return r.fulfill({ contentType: 'text/javascript', body: `window.seen = fbq.queue.splice(0).map((a) => [...a]); fbq.callMethod = (...a) => window.seen.push(a); document.cookie = '_fbp=fb.1.1.${Math.round(Math.random() * 1e9)}; path=/'` }) })
  await context.route('http://localhost:3100/**', (r) => r.continue({ headers: { ...r.request().headers(), ...headers } }))
  return () => loads
}
const us = { 'x-vercel-ip-country': 'US' }, visit = (page: Page) => page.waitForResponse('**/api/visit')

test('where a yes is needed, nothing happens before it, and no is respected', async ({ page, context }) => {
  const loads = await record(context, { 'x-vercel-ip-country': 'DE' }), calls: string[] = []
  page.on('request', (r) => calls.push(r.url()))
  for (const p of ['/', '/pricing', '/demo', '/start', '/signup']) { await page.goto(p); await expect(page.getByText('May we tell Meta that you visited?')).toBeVisible() }
  await page.getByRole('button', { name: 'Don’t allow' }).click()
  await expect(page.getByText('May we tell Meta that you visited?')).toHaveCount(0)
  await page.goto('/pricing'); await page.waitForTimeout(2000)
  expect(loads()).toBe(0); expect(calls.some((u) => u.includes('/api/visit'))).toBe(false)
  await page.goto('/privacy#ads'); await expect(page.getByText('For this browser it is now off')).toBeVisible()
  const counted = visit(page)
  await page.getByRole('button', { name: 'Allow', exact: true }).click(); await expect(page.getByText('For this browser it is now on')).toBeVisible()
  await page.goto('/'); await counted; expect(loads()).toBe(1)
  await page.goto('/privacy'); await page.getByRole('button', { name: 'Don’t allow' }).click(); await expect(page.getByText('For this browser it is now off')).toBeVisible()
  expect((await context.cookies()).filter((c) => c.name.startsWith('_fb'))).toEqual([])
})
test('in Canada it is on from the start, says so, and can be turned off', async ({ page, context }) => {
  await record(context, { 'x-vercel-ip-country': 'CA', 'x-vercel-ip-country-region': 'ON' })
  const done = visit(page); await page.goto('/pricing'); await done
  await expect(page.getByText('We tell Meta that you visited.')).toBeVisible()
  await page.getByRole('button', { name: 'Turn it off' }).click(); await expect(page.getByText('We tell Meta that you visited.')).toHaveCount(0)
  const calls: string[] = []; page.on('request', (r) => calls.push(r.url()))
  await page.goto('/'); await page.waitForTimeout(2000); expect(calls.some((u) => /api\/visit|facebook/.test(u))).toBe(false)
  await page.goto('/privacy#ads'); await expect(page.getByText('For this browser it is now off')).toBeVisible()
})
test('Quebec is asked first', async ({ request }) => {
  const html = async (region: string) => (await request.get('/pricing', { headers: { 'x-vercel-ip-country': 'CA', 'x-vercel-ip-country-region': region } })).text()
  expect(await html('QC')).toContain('May we tell Meta that you visited?'); expect(await html('QC')).not.toContain('1234567890'); expect(await html('BC')).toContain('1234567890')
})
test('a browser that says do not share is believed', async ({ request }) => {
  // Playwright cannot make a page send Sec-GPC, so this compares what the server sends back.
  const counted = async (h: Record<string, string>) => (await (await request.get('/pricing', { headers: { ...us, ...h } })).text()).includes('1234567890')
  expect(await counted({})).toBe(true); expect(await counted({ 'sec-gpc': '1' })).toBe(false)
})
test('a visit is reported twice under one id, and pages with answers never load the script', async ({ page, context }) => {
  const loads = await record(context, us)
  let done = visit(page); await page.goto('/pricing?utm_source=facebook&fbclid=AbC_123'); await done
  const seen = await scripted(page)
  expect(seen).toContainEqual(['set', 'autoConfig', false, '1234567890'])
  const id = (seen.find((s) => s[1] === 'PageView')![3] as { eventID: string }).eventID
  await expect.poll(async () => (await sent()).filter((e) => e.event_id.startsWith(id)).map((e) => e.event_name)).toEqual(['PageView', 'ViewContent'])
  const e = (await sent()).find((x) => x.event_id === id)!
  expect(e.path).toBe('/meta/v24.0/1234567890/events'); expect(e.event_source_url).toBe('http://localhost:3100/pricing')
  expect(e.user_data.fbc).toMatch(/^fb\.1\.\d+\.AbC_123$/); expect(e.user_data.fbp).toBeTruthy(); expect(Object.keys(e.user_data).sort()).toEqual(['client_user_agent', 'fbc', 'fbp'])
  for (const p of ['/start', '/signup', '/?deleted=1']) { done = visit(page); await page.goto(p); await done }
  expect(loads()).toBe(1)
})
test('joining and paying are reported once, and nothing about a device ever is', async ({ page, context, browserName }) => {
  const loads = await record(context, us), email = address()
  let done = visit(page); await page.goto('/pricing'); await done
  await page.goto('/signup'); await page.getByLabel('Email').fill(email); await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await page.goto(await mail(email, /Confirm/)); await expect(page.getByText('You need a plan before you add a device')).toBeVisible()
  await page.goto('/pricing?plan=monthly'); await page.getByRole('button', { name: 'Pay today instead' }).click(); await page.getByRole('link', { name: 'Pay', exact: true }).click()
  await expect(page.getByText('Your plan is ready')).toBeVisible()
  const mine = async () => (await sent()).filter((e) => (e.user_data.em as string[] | undefined)?.[0] === hash(email))
  await expect.poll(async () => (await mine()).map((e) => e.event_name)).toEqual(['Lead', 'CompleteRegistration', 'InitiateCheckout', 'Purchase'])
  expect((await mine())[3].custom_data).toEqual({ currency: 'CAD', value: 20, content_name: 'monthly' })
  const { rows: [{ d }] } = await db.query('select raw_user_meta_data d from auth.users where email = $1', [email]); expect(d.ads ?? null).toBeNull()
  // From here on: a device, its page, help. Not one more event, and no script, even going back to a public page.
  const before = (await sent()).length, was = loads(), outside: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:3100') && !/^(data|blob):/.test(r.url())) outside.push(r.url()) })
  const id = await addDevice(page, 'My iPhone'); await page.goto('/support?topic=emergency'); await page.goto('/devices/' + id)
  expect(outside).toEqual([]); expect((await mine()).length).toBe(4)
  done = visit(page); await page.evaluate(() => { location.href = '/pricing' }); await done
  expect(loads(), browserName).toBe(was); expect(before).toBeGreaterThan(0)
  const all = JSON.stringify((await sent()).filter((e) => JSON.stringify(e).includes(hash(email))))
  expect(all).not.toContain(email); expect(all).not.toContain(id); expect(all).not.toMatch(/iPhone|device|support/)
})
test('someone who said no can still join a plan, unreported', async ({ page, context }) => {
  await record(context, us)
  await page.goto('/privacy'); await page.getByRole('button', { name: 'Don’t allow' }).click(); await expect(page.getByText('For this browser it is now off')).toBeVisible()
  const email = await member(page, null)
  await page.goto('/pricing'); await page.getByRole('button', { name: 'Try monthly free' }).click(); await page.getByRole('link', { name: 'Pay', exact: true }).click()
  await expect(page.getByText('Your plan is ready')).toBeVisible()
  expect((await sent()).filter((e) => JSON.stringify(e).includes(hash(email)))).toEqual([])
})
test('starting a free trial is never reported as a purchase', async ({ page, context }) => {
  await record(context, us); const email = await member(page, null)
  await page.goto('/pricing'); await page.getByRole('button', { name: 'Try monthly free' }).click(); await page.getByRole('link', { name: 'Pay', exact: true }).click()
  await expect(page.getByText('Your plan is ready')).toBeVisible(); await page.waitForTimeout(1000)
  expect((await sent()).filter((e) => JSON.stringify(e).includes(hash(email))).map((e) => e.event_name)).not.toContain('Purchase')
})
