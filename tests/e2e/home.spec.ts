import { expect, test } from '@playwright/test'
import { address, mail, password } from './helpers'

test('the walkthrough runs from a closed app to the 72 hour wait, by touch alone', async ({ page }) => {
  await page.goto('/')
  const walk = page.locator('.walk')
  await walk.getByRole('button', { name: 'Ask For More Time' }).click()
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
  await at('#trust'); await expect(bar).toBeVisible()
  for (const s of ['#see', '.panel', '#pricing', '.end']) { await at(s); await expect(bar).toBeHidden() }
  await at('#recovery'); await expect(bar).toBeVisible(); await bar.getByRole('link').click(); await expect(page).toHaveURL('/start')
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
test('a plan chosen before signing up is still chosen after confirming the email', async ({ page, context }) => {
  const email = address()
  await page.goto('/pricing'); await page.getByRole('button', { name: 'Choose monthly' }).click()
  await expect(page).toHaveURL(/\/signup\?/)
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  await page.goto(await mail(email, /Confirm/))
  await expect(page).toHaveURL('/pricing?plan=monthly')
  expect((await context.cookies()).some((c) => c.name === 'plan')).toBe(false)
  await page.getByRole('button', { name: 'Choose monthly' }).click(); await expect(page.getByRole('link', { name: 'Pay' })).toBeVisible()
})
test('the homepage challenge carries on when the browser never lets sound start', async ({ page }) => {
  await page.addInitScript(() => { AudioContext.prototype.resume = () => new Promise(() => {}); Object.defineProperty(AudioContext.prototype, 'state', { get: () => 'suspended' }) })
  await page.goto('/'); await page.getByRole('button', { name: 'Start the demo' }).click()
  const cue = page.locator('.cue'); await expect(cue).toHaveText('Listen, then tap.')
  await expect(cue).toHaveAttribute('data-n', '2', { timeout: 20_000 }); await expect(cue).not.toHaveText('Listen, then tap.')
})
