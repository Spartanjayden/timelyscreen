import { expect, test, type Page } from '@playwright/test'
import { addDevice, choose, db, endNow, hearPasscode, listen, member, password, readCode, signIn, skipTo, startCommitment, walkGuide } from './helpers'

// Strict stays off until an iPhone has shown that it holds, so it is opened here for one device type,
// in the local database only. What opens it for real is tested in tests/db/strict.test.ts.
test.describe.configure({ mode: 'serial' })
let real = ''
test.beforeAll(async () => {
  real = (await db.query(`select pg_get_functiondef('ts_private.strict_open()'::regprocedure) d`)).rows[0].d
})
const open = () => db.query(`create or replace function ts_private.strict_open() returns jsonb language sql stable set search_path = '' as $$ select '["iphone:27"]'::jsonb $$`)
test.afterAll(() => db.query(real))

/** A commitment made twelve hours ago: decided at 2 PM, regretted at 2 AM. */
const later = (id: string, hours = 12) => db.query(`update ts_private.devices set started_at = started_at - $2 * interval '1 hour', unlock_at = unlock_at - $2 * interval '1 hour' where id = $1`, [id, hours])
const answers = async (page: Page) => {
  await page.goto('/start'); await page.getByRole('button', { name: 'Start' }).click()
  for (const pick of ['Quitting completely', 'iPhone', 'Late at night', 'Adult sites', 'Willpower', 'I knew the code', 'A month', 'I’d rather keep it to myself', 'Make it properly hard']) {
    await page.locator('.option', { hasText: pick }).first().click(); await page.getByRole('button', { name: 'Continue' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Here’s your setup.' })).toBeVisible()
}

test('while Strict is closed, buyers are told before they pay, and nobody is given Standard instead', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByText('A strict mode for people doing this alone isn’t ready.')).toBeVisible()
  await answers(page)
  await expect(page.getByText('We can’t offer that yet.')).toBeVisible()
  await member(page)
  await addDevice(page, 'My iPhone')
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('radio', { name: 'Strict' })).toBeDisabled()
  await expect(page.locator('input[name=recovery]:checked')).toHaveCount(0)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('Choose one to continue.')).toBeVisible()
})
test('someone alone who wants it properly hard gets Strict, and it can’t be undone at 2 AM', async ({ page, browser }) => {
  test.setTimeout(240_000)
  await open()
  await answers(page)
  await expect(page.getByRole('radio', { name: 'Strict' })).toBeChecked()
  await page.getByRole('button', { name: 'Use this setup' }).click()
  const email = await member(page)
  const id = await addDevice(page, 'My iPhone')
  await test.step('every change that Strict makes is said out loud', async () => {
    const next = page.getByRole('button', { name: 'Continue' })
    await next.click(); await next.click()
    await expect(page.getByRole('radio', { name: 'Strict' })).toBeChecked()
    await expect(page.getByText('yours is now 7 days instead of 30 days')).toBeVisible()
    await next.click()
    await expect(page.getByText('Wait three days, erase the device, or use another one.')).toBeVisible()
    await page.getByRole('checkbox', { name: /This is my own device/ }).check()
    await page.getByRole('button', { name: 'Start setting up' }).click()
  })
  const steps = await walkGuide(page)
  expect(steps).toEqual(expect.arrayContaining(['Turn off Share Across Devices', 'Set Installing Apps to Blocked', 'Set Account Changes to Don’t Allow']))
  const heard = await hearPasscode(page)
  const start = page.getByRole('button', { name: 'Start my 7 days' })
  await test.step('the lock is proved, and a spare saved, before anything starts', async () => {
    await expect(page.getByText('I tapped Cancel, then Skip, when it asked for an Apple Account')).toBeVisible()
    for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
    await expect(start).toBeDisabled()
    await page.getByRole('button', { name: 'Check the lock' }).click()
    await page.getByText('20 seconds', { exact: true }).click()
    const reply = page.waitForResponse('**/proof?*')
    await page.getByRole('button', { name: /Start the 20 second/ }).click()
    const r = await reply
    expect(listen(await r.body(), r.headers(), false, true).code).toBe(heard.code)
    await skipTo(page, 1)
    await page.getByRole('button', { name: 'Yes, it opened' }).click()
    await expect(page.getByText('Checked. The lock opened.')).toBeVisible()
    for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
    await expect(start).toBeDisabled()
    const file = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download the sealed file' }).click()
    await file
    await expect(page.getByText('Downloaded.')).toBeVisible()
    await expect(start).toBeDisabled()
    await page.getByRole('checkbox', { name: /nobody can reset this passcode for me/ }).check()
    await start.click()
    await expect(page.getByRole('heading', { name: 'Your commitment is running' })).toBeVisible()
  })

  await later(id)
  const seen: string[] = []
  page.on('response', async (r) => { seen.push(await r.text().catch(() => '')) })
  const nothing = async () => { expect(await page.locator('body').innerText()).not.toContain(heard.code); await expect(page.getByTestId('code')).toHaveCount(0) }
  await test.step('2 AM: refreshing, signing in again and another browser change nothing', async () => {
    await page.reload(); await nothing()
    await expect(page.getByText('I set something up wrong')).toHaveCount(0)
    await expect(page.getByText(/Forgot Passcode/)).toHaveCount(0)
    const other = await (await browser.newContext()).newPage()
    await signIn(other, email); await other.getByRole('link', { name: 'My iPhone', exact: true }).click()
    await expect(other.getByRole('heading', { name: 'Your commitment is running' })).toBeVisible(); await other.close()
  })
  await test.step('2 AM: the server refuses every way of asking directly', async () => {
    const auth = await (await fetch('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })).json()
    const ask = async (op: string, args = {}) => (await (await fetch('http://127.0.0.1:54321/rest/v1/rpc/ts_api', { method: 'POST', headers: { apikey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', authorization: 'Bearer ' + auth.access_token, 'content-type': 'application/json' }, body: JSON.stringify({ op, args: { id, ...args } }) })).json()).hint
    expect(await ask('reveal')).toBe('still_locked')
    expect(await ask('setup_wrong')).toBe('too_late')
    for (const [op, args] of [['proof', {}], ['issue', { voice: '2' }], ['interrupted', {}], ['resolve', { answer: 'show' }], ['complete', { confirmed: true }], ['restart', {}], ['remove', { confirmed: true }], ['delete_account', {}], ['configure', { days: 1, recovery: 'own', restrictions: { web: true }, terms: true, rules: '2' }]] as const)
      expect([op, await ask(op, args)]).toEqual([op, expect.stringMatching(/./)])
    for (const p of ['proof', 'instructions']) expect(await page.evaluate(([d, p]) => fetch(`/api/devices/${d}/${p}`, { method: 'POST' }).then((r) => r.status), [id, p])).toBe(409)
    expect((await db.query('select status from ts_private.devices where id = $1', [id])).rows[0].status).toBe('active')
  })
  await test.step('2 AM: ending the plan does not end the commitment', async () => {
    await db.query(`update ts_private.entitlements set status = 'canceled', period_end = now() - interval '1 day' where user_id = (select id from auth.users where email = $1)`, [email])
    await page.reload(); await nothing(); await expect(page.getByRole('heading', { name: 'Your commitment is running' })).toBeVisible()
  })
  await test.step('2 AM: a change of mind means three days, and it can be cancelled', async () => {
    await page.getByText('I’ve changed my mind').click()
    await page.getByRole('button', { name: 'Start the three day wait' }).click()
    await expect(page.getByRole('heading', { name: 'You asked to stop early' })).toBeVisible(); await nothing()
    await expect(page.getByRole('button', { name: /open my passcode/ })).toHaveCount(0)
    await page.getByRole('button', { name: 'Cancel and keep going' }).click()
    await page.getByText('I’ve changed my mind').click()
    await expect(page.getByText('You can ask again from')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start the three day wait' })).toHaveCount(0)
  })
  expect(seen.filter((t) => new RegExp(`(code|pin|passcode)\\W{1,6}${heard.code}`, 'i').test(t))).toEqual([])
  await test.step('on the date, the same code comes back without a plan', async () => {
    await endNow(id); await page.reload()
    await page.getByRole('button', { name: 'Get my passcode' }).click()
    expect(await readCode(page)).toBe(heard.code)
  })
})
test('a setup mistake can be undone in the first hour', async ({ page }) => {
  await member(page)
  await addDevice(page, 'My iPhone'); await choose(page, { days: '30 days' }); await walkGuide(page)
  const heard = await hearPasscode(page); await startCommitment(page)
  await page.getByText('I set something up wrong').click()
  await page.getByRole('checkbox', { name: /fix my setup/ }).check()
  await page.getByRole('button', { name: 'Undo my setup' }).click()
  await expect(page.getByRole('heading', { name: 'Your Screen Time passcode' })).toBeVisible()
  expect(await readCode(page)).toBe(heard.code)
})
