import { expect, test } from '@playwright/test'
import { db, member } from './helpers'
import { inspect } from './inspect'

// Every version is closed until its phone test has passed, so this first looks at the site as it is
// then, and opens one version for the tests that follow, in the local database only. What opens it for
// real is tested in tests/db/lockdown.test.ts.
test.describe.configure({ mode: 'serial' })
test('while nothing is open, people are told before they pay, and offered nothing weaker', async ({ page }) => {
  await db.query(`update ts_private.settings set value = 'off' where key = 'modes'`)
  for (const p of ['/', '/pricing']) {
    await page.goto(p)
    await expect(page.getByText('New lockdowns aren’t open yet, so there’s nothing to buy.')).toBeVisible()
    await expect(page.getByRole('button', { name: /^Choose / })).toHaveCount(0)
    expect(await page.locator('main').innerText()).not.toMatch(/\bStandard\b|Accountability|\bStrict\b|\bMode\b/)
  }
  await member(page); await page.goto('/devices/new')
  await expect(page.getByText('Not available yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await inspect(page, 'lockdown-closed')
})
test('open one version', async () => {
  await db.query(`create or replace function ts_private.lockdown_open() returns jsonb language sql stable set search_path = '' as $$ select '["iphone:27"]'::jsonb $$`)
})
