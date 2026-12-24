import { expect, test } from '@playwright/test'
import { practise } from './helpers'

test('the memory test runs from start to finish, and sends nothing', async ({ page }) => {
  test.setTimeout(330_000)
  await page.goto('/voice-test')
  const sent: string[] = []
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()) })
  await page.getByRole('button', { name: 'Start practice' }).click()
  await page.getByRole('button', { name: 'Stop practice' }).click()
  // Entered three times, with Apple's recovery screen described in between.
  await practise(page, 'Straight away: what was the code?')
  await page.getByLabel('The code').fill('0000')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText(/We’ll ask you again in/)).toBeVisible()
  await page.evaluate(() => { const now = Date.now; Date.now = () => now() + 601_000 })
  await expect(page.getByRole('heading', { name: 'What was the code?' })).toBeVisible()
  await page.getByLabel('The code').fill('0000')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByTestId('result')).toContainText(/Finished on try 1\. Speed: normal\. Wrong entries before that: 0\./)
  expect(sent).toEqual([])
})
