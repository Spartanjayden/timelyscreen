import { spawn, type ChildProcess } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { env } from '../../playwright.config'

// Audit issues 10 and 11: the live site as it is before email and Stripe are connected.
const url = 'http://localhost:3101'
let server: ChildProcess
test.describe.configure({ mode: 'serial' })
test.beforeAll(async () => {
  const { STRIPE_SECRET_KEY: _, ...rest } = env
  server = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', '3101'], { env: { ...process.env, ...rest, SITE_URL: url, VERCEL: '1', STRIPE_SECRET_KEY: '', EMAIL_READY: '' }, stdio: 'ignore' })
  await expect.poll(() => fetch(url).then((r) => r.status, () => 0), { timeout: 20_000 }).toBe(200)
})
test.afterAll(() => { server.kill() })
test('11: while checkout is closed, every page with prices says so and none offers to charge', async ({ page }) => {
  for (const p of ['/', '/pricing']) {
    await page.goto(url + p)
    await expect(page.getByText('Checkout is not open yet, so nobody can be charged.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Choose / })).toHaveCount(0)
    await expect(page.locator('.price').first()).toBeVisible()
  }
})
test('10: sign-up admits that emails may not arrive until a provider is connected', async ({ page }) => {
  await page.goto(url + '/signup')
  await expect(page.getByText('your confirmation email may not arrive')).toBeVisible()
})
test('the refund promise is the same on the price page and in the terms, and never opens a code', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.locator('main')).toContainText('within 7 days of your first payment')
  await expect(page.locator('main')).toContainText('A refund doesn’t open a passcode early')
  await page.getByRole('link', { name: 'How refunds work' }).click()
  await expect(page).toHaveURL('/terms#refunds')
  await expect(page.locator('main')).toContainText('within 7 days of your first payment')
  await page.locator('#refunds + p a').click()
  await expect(page.getByLabel('About')).toHaveValue('billing')
})
