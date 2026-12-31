import { expect, test } from '@playwright/test'
import { address, mail, password } from './helpers'

test('the walkthrough runs from a blocked site to the 72 hour wait, by touch alone', async ({ page }) => {
  await page.goto('/demo')
  const walk = page.locator('.walk')
  await walk.getByRole('button', { name: 'Allow Website' }).click()
  await walk.getByRole('button', { name: /^Open Content/ }).click()
  for (let i = 0; i < 2; i++) for (const d of '0000') await walk.getByRole('button', { name: d, exact: true }).click()
  await expect(walk.getByText(/^Wrong passcode/)).toBeVisible()
  await walk.getByRole('button', { name: 'Next' }).click()
  await walk.getByRole('button', { name: 'Get help or stop early' }).click()
  await walk.getByRole('button', { name: 'Start the 72-hour wait' }).click()
  await expect(walk.getByRole('heading', { name: 'Then you wait 72 hours' })).toBeVisible()
  await expect(walk.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/start')
  await walk.getByRole('button', { name: 'Back' }).click(); await expect(walk.getByRole('heading', { name: 'You can ask to stop early' })).toBeVisible()
})
test('on a phone, the main action follows once the first one is gone, and never covers another', async ({ page, context }) => {
  await context.route('http://localhost:3100/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-vercel-ip-country': 'US' } }))
  await context.route('https://connect.facebook.net/**', (r) => r.fulfill({ body: '' }))
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/')
  const bar = page.locator('.sticky'), at = (s: string) => page.locator(s).evaluate((e) => e.scrollIntoView())
  await expect(bar).toBeHidden()
  await at('#how'); await expect(bar).toBeVisible()
  for (const s of ['.turn table', '#pricing', '.end']) { await at(s); await expect(bar).toBeHidden() }
  await at('#trust'); await expect(bar).toBeVisible(); await bar.getByRole('link').click(); await expect(page).toHaveURL('/start')
})
test('the following button stands on the ad notice, and drops when it is answered', async ({ page, context }) => {
  await context.route('http://localhost:3100/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-vercel-ip-country': 'CA', 'x-vercel-ip-country-region': 'ON' } }))
  await context.route('https://connect.facebook.net/**', (r) => r.fulfill({ body: '' }))
  await page.setViewportSize({ width: 390, height: 664 }); await page.goto('/'); await page.locator('#how').evaluate((e) => e.scrollIntoView())
  const bar = page.locator('.sticky'); await expect(bar).toBeVisible()
  const notice = page.getByRole('complementary', { name: 'Ad measurement' }), end = async () => { const b = await bar.boundingBox(); return b ? b.y + b.height : Infinity } // hidden while it scrolls past another button
  await expect.poll(end).toBeLessThanOrEqual((await notice.boundingBox())!.y + 1)
  await page.getByRole('button', { name: 'Turn it off' }).click(); await expect.poll(end).toBe(664)
})
test('on a phone, the menu closes when it leads to a place on the same page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/')
  await page.getByText('Menu', { exact: true }).click(); await page.locator('.menu').getByRole('link', { name: 'Pricing' }).click()
  await expect(page.getByRole('heading', { name: 'Choose your plan.' })).toBeInViewport(); await expect(page.locator('.menu')).not.toHaveAttribute('open', '')
})
test('every link on the homepage and the security page leads somewhere', async ({ page, request }) => {
  for (const p of ['/', '/security', '/support', '/pricing']) {
    await page.goto(p)
    const links = await page.locator('a[href^="/"], a[href^="#"]').evaluateAll((all) => [...new Set(all.map((a) => (a as HTMLAnchorElement).href))])
    for (const l of links) {
      const u = new URL(l), r = await request.get(u.pathname + u.search); expect(r.status(), l).toBe(200)
      if (u.hash) expect(await r.text(), l).toContain(`id="${u.hash.slice(1)}"`)
    }
  }
})
test('a plan chosen before signing up is still chosen after confirming the email', async ({ page }) => {
  const email = address()
  await page.goto('/pricing'); await page.getByRole('button', { name: 'Try monthly free' }).click()
  await expect(page).toHaveURL(/\/signup\?/)
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await page.goto(await mail(email, /Confirm/))
  await expect(page).toHaveURL('/pricing?plan=monthly')
  await page.getByRole('button', { name: 'Try monthly free' }).click(); await expect(page.getByRole('link', { name: 'Pay', exact: true })).toBeVisible()
})
test('the demo carries on when the browser never lets sound start', async ({ page }) => {
  await page.addInitScript(() => { AudioContext.prototype.resume = () => new Promise(() => {}); Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' }) })
  await page.goto('/demo'); await page.getByRole('button', { name: 'Start practice' }).click()
  const cue = page.locator('.cue'); await expect(cue).toHaveText('Listen, then tap.')
  await expect(cue).toHaveAttribute('data-n', '2', { timeout: 20_000 }); await expect(cue).not.toHaveText('Listen, then tap.')
})
test('the short demo plays once by itself, and can be paused, replayed and left alone', async ({ page }) => {
  await page.goto('/')
  const show = page.locator('.show'); await show.scrollIntoViewIfNeeded()
  await expect(show.getByText('Illustration')).toBeVisible()
  await show.getByRole('button', { name: 'Pause' }).click(); await expect(show.getByRole('button', { name: 'Play' })).toBeVisible()
  await show.getByRole('button', { name: 'Play' }).click()
  await expect(show.getByText('It needs the Screen Time passcode.')).toBeVisible(); await expect(show.locator('.held')).toBeVisible()
  await show.getByRole('button', { name: 'Replay' }).click(); await expect(show.getByText('Someone opens a porn site.')).toBeVisible()
  // Nobody who asked for less motion sees it move, and the first picture carries the point without script.
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.reload(); await show.scrollIntoViewIfNeeded(); await page.waitForTimeout(2500)
  await expect(show.getByText('Porn sites are blocked. DETOXX holds the passcode.')).toBeVisible(); await expect(show.getByRole('button', { name: 'Play' })).toBeVisible()
})
test('the headline is A, unless an ad link names another that exists', async ({ page }) => {
  for (const [q, text] of [['', 'Block porn. Make it hard to unblock.'], ['?utm_content=hero-b', 'The porn blocker that’s harder to quit.'], ['?utm_content=hero-c', 'Decide at 1 PM. Stick to it at 1 AM.'], ['?utm_content=hero-z', 'Block porn. Make it hard to unblock.']]) {
    await page.goto('/' + q); await expect(page.getByRole('heading', { level: 1 })).toHaveText(text)
  }
})
test('a browser marked as ours is left out of the counts until it is unmarked', async ({ page, context }) => {
  await context.route('http://localhost:3100/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-vercel-ip-country': 'US' } }))
  await context.route('https://connect.facebook.net/**', (r) => r.fulfill({ body: '' }))
  const sent: string[] = []; page.on('request', (r) => { if (/api\/visit|_vercel|insights|facebook/.test(r.url())) sent.push(r.url()) })
  await page.goto('/?count=off'); await page.goto('/pricing'); await page.waitForTimeout(1500); expect(sent).toEqual([])
  const again = page.waitForRequest('**/api/visit'); await page.goto('/?count=on'); await again
})
test('labels an ad adds to the link are dropped from the address, so the next page can be counted', async ({ page }) => {
  await page.goto('/?utm_source=ig&fbclid=abc&brid=xyz&campaign_id=1'); await expect(page).toHaveURL('/?utm_source=ig&fbclid=abc')
  await page.locator('.open').getByRole('link', { name: /^Block porn/ }).click(); await expect(page).toHaveURL('/start')
  expect(await page.evaluate(() => (window as unknown as { va?: unknown }).va !== undefined)).toBe(true)
})
test('the homepage shows real steps, offers the link for later, and has no reviews until there are some', async ({ page, context }) => {
  await page.goto('/'); await expect(page.locator('.peek .phone')).toHaveCount(3); await expect(page.locator('#reviews')).toHaveCount(0)
  await page.evaluate(() => { Object.assign(navigator, { share: (x: unknown) => { (window as unknown as { shared: unknown }).shared = x; return Promise.resolve() } }) })
  await page.getByRole('button', { name: 'Send yourself the link' }).click()
  expect(await page.evaluate(() => (window as unknown as { shared: unknown }).shared)).toEqual({ url: 'http://localhost:3100/' })
})
