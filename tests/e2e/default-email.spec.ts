import { expect, test } from '@playwright/test'
import { address, password, signIn } from './helpers'

// Supabase's own email templates, as production uses until it has an email provider. Runs only
// when the local stack is started without our templates: DEFAULT_EMAILS=1.
test.skip(!process.env.DEFAULT_EMAILS, 'needs a stack with default emails')
async function link(to: string, subject: RegExp) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch('http://127.0.0.1:54324/api/v1/search?query=' + encodeURIComponent('to:' + to))).json()
    const m = messages.find((x: { Subject: string }) => subject.test(x.Subject))
    if (m) return ((await (await fetch('http://127.0.0.1:54324/api/v1/message/' + m.ID)).json()).HTML as string).match(/href="([^"]+)"/)![1].replaceAll('&amp;', '&')
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('No email')
}
async function register(page: import('@playwright/test').Page) {
  const email = address()
  await page.goto('/signup')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  return email
}
test('confirm and reset in the same browser', async ({ page }) => {
  const email = await register(page)
  await page.goto(await link(email, /confirm/i))
  await expect(page.getByRole('heading', { name: 'Your devices' })).toBeVisible()
  await page.goto('/account'); await page.getByRole('button', { name: 'Sign out' }).click(); await page.waitForURL('/')
  await page.goto('/forgot'); await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(page.getByText('on its way')).toBeVisible()
  await page.goto(await link(email, /reset/i))
  await expect(page.getByRole('heading', { name: 'Choose a new password' })).toBeVisible()
})
test('links opened in another browser explain what to do', async ({ page, browser }) => {
  const email = await register(page), other = await (await browser.newContext()).newPage()
  await other.goto(await link(email, /confirm/i))
  await expect(other.getByText('Your email is confirmed')).toBeVisible()
  await signIn(other, email)
  await expect(other.getByRole('heading', { name: 'Your devices' })).toBeVisible()
  await page.goto('/forgot'); await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Send reset link' }).click()
  const third = await (await browser.newContext()).newPage()
  await third.goto(await link(email, /reset/i))
  await expect(third.getByText('has to be opened in the browser')).toBeVisible()
})
test('changing email with default messages', async ({ page }) => {
  const email = await register(page), next = address()
  await page.goto(await link(email, /confirm/i))
  await page.goto('/account')
  await page.getByLabel('Email', { exact: true }).fill(next)
  await page.getByRole('button', { name: 'Change email' }).click()
  await expect(page.getByText('Check both')).toBeVisible()
  await page.goto(await link(email, /change|new/i))
  await page.goto(await link(next, /email address|email change|new email/i))
  await page.goto('/account')
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(next)
})
