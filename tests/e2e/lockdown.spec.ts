import { expect, test, type Locator, type Page } from '@playwright/test'
import { db, endNow, hearPasscode, listen, member, password as login, readCode, signIn, skipTo, walkGuide, address, mail, password } from './helpers'
import { inspect } from './inspect'

// What a new customer gets. lockdown.before.ts opens one version, in the local database only.
const later = (id: string, hours = 12) => db.query(`update ts_private.devices set started_at = started_at - $2 * interval '1 hour', unlock_at = unlock_at - $2 * interval '1 hour' where id = $1`, [id, hours])
const old = /\bStandard\b|Accountability|\bStrict\b|\bMode\b/

async function start(page: Page, chosen = false) {
  await page.goto('/devices/new')
  await page.getByLabel(/^Name/).fill('My iPhone')
  await expect(page.getByText('You’ll create a second Apple Account.')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: chosen ? 'Check your lockdown' : 'Set up My iPhone' })).toBeVisible()
  const id = page.url().split('/').pop()!
  if (!chosen) {
    for (const name of [/^Porn and adult websites/, /^No new apps/, /^No Apple Account changes/]) { const box = page.getByRole('checkbox', { name }); await expect(box).toBeDisabled(); await expect(box).toBeChecked() }
    await expect(page.getByRole('checkbox')).toHaveCount(4); await expect(page.getByRole('checkbox', { name: /^Reddit/ })).not.toBeChecked()
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  await expect(page.getByText('24 hours a day, every day')).toBeVisible()
  await expect(page.getByText('We store your passcode and the second account’s password')).toBeVisible()
  await page.getByRole('checkbox', { name: /This is my own device/ }).check()
  await page.getByRole('button', { name: 'Start setting up' }).click()
  await expect(page.getByRole('heading', { name: /second Apple Account/ })).toBeVisible()
  return id
}
async function account(page: Page) {
  await page.getByRole('button', { name: 'Show the password' }).click()
  const secret = (await page.getByTestId('password').textContent())!
  for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
  await page.getByRole('button', { name: 'Continue' }).click()
  return secret
}
async function check(page: Page) {
  await page.getByRole('button', { name: /My iPhone|iPhone accepted it/ }).click()
  await page.getByRole('button', { name: 'Check the lock' }).click()
  await page.getByText('20 seconds', { exact: true }).click()
  const reply = page.waitForResponse('**/proof?*')
  await page.getByRole('button', { name: /Start the 20 second/ }).click()
  const r = await reply, heard = listen(await r.body(), r.headers(), false, true)
  await skipTo(page, 1)
  await page.getByRole('button', { name: 'Yes, it opened' }).click()
  await expect(page.getByRole('heading', { name: 'Save your sealed file' })).toBeVisible()
  return heard.code
}
async function activate(page: Page) {
  const file = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download the sealed file' }).click(); await file
  await expect(page.getByRole('heading', { name: 'Final checks' })).toBeVisible()
  const go = page.getByRole('button', { name: 'Activate lockdown' })
  await expect(go).toBeDisabled()
  for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
  await go.click()
  await expect(page.getByRole('heading', { name: 'Your lockdown is active' })).toBeVisible()
}
const setUp = async (page: Page) => {
  await member(page); const id = await start(page), secret = await account(page)
  await walkGuide(page)
  return { id, secret }
}

test('a version that is not open says so, next to one that is', async ({ page }) => {
  await page.goto('/pricing')
  await expect(page.getByText('iPhone with iOS 27. Check your version')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Try / }).first()).toBeVisible()
  await member(page); await page.goto('/devices/new')
  await expect(page.getByText('Not available yet.')).toHaveCount(0)
  await page.getByText('26', { exact: true }).click()
  await expect(page.getByText('Not available yet.')).toBeVisible(); await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()
  await page.getByText('27 or later', { exact: true }).click(); await page.getByText('Mac', { exact: true }).click()
  await expect(page.getByText('We can’t lock a Mac on version 27 or later yet.')).toBeVisible()
})
test('no public page offers the earlier modes', async ({ page }) => {
  for (const p of ['/', '/start', '/pricing', '/security', '/support', '/privacy', '/terms', '/guides', '/guides/recovery', '/guides/limits', '/guides/first-days', '/guides/ending']) {
    await page.goto(p); expect(await page.locator('main').innerText(), p).not.toMatch(old)
  }
})
test('one person sets it up, cannot undo it at 2 AM, and gets everything back', async ({ page, browser }) => {
  test.setTimeout(300_000)
  const urls: string[] = [], logs: string[] = [], bodies: string[] = []
  page.on('request', (r) => urls.push(r.url())); page.on('console', (m) => logs.push(m.text()))
  const email = await member(page)
  await page.goto('/start')
  await page.getByRole('checkbox', { name: /^Reddit/ }).check(); await page.getByRole('spinbutton', { name: /type the number of days/ }).fill('45')
  expect(await page.locator('main').innerText()).not.toMatch(old)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).toHaveURL('/devices/new')
  let shown = ''
  const id = await start(page, true)
  // What was chosen on the first screen is what the server keeps, and what the guide sets up.
  expect((await db.query('select restrictions, days from ts_private.devices where id = $1', [id])).rows[0]).toEqual({ restrictions: { web: true, install: true, account: true, reddit: true }, days: 45 })
  const secret = await test.step('the second account comes first, with a password from us', async () => {
    await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled()
    await inspect(page, 'lockdown-account')
    await page.getByRole('button', { name: 'Show the password' }).click()
    shown = (await page.getByTestId('password').textContent())!
    expect(shown).toMatch(/^Dx7(-[b-z2-9]{4}){4}$/)
    await page.reload()
    const again = await account(page); expect(again).toBe(shown)
    return again
  })
  const steps = await walkGuide(page)
  expect(steps).toEqual(expect.arrayContaining(['Set a temporary passcode: 1234', 'Delete other browsers', 'Choose Limit Adult Websites', 'Block Reddit and a test website', 'Check that it works', 'Set Installing Apps to Blocked', 'Set Account Changes to Don’t Allow']))
  const heard = await test.step('the voice replaces the temporary passcode', async () => {
    await page.getByRole('button', { name: 'Play test sound' }).click()
    await page.reload()
    return hearPasscode(page, { title: /Add your second Apple Account/ })
  })
  await test.step('the password is there for the recovery step, then the lock is proved', async () => {
    await expect(page.getByTestId('password')).toHaveCount(0)
    await page.getByRole('button', { name: 'Show the password' }).click()
    await expect(page.getByTestId('password')).toHaveText(secret)
    await inspect(page, 'lockdown-recovery')
    expect(await check(page)).toBe(heard.code)
    await inspect(page, 'lockdown-spare')
    const text = await page.evaluate(async (i) => (await fetch(`/api/devices/${i}/sealed`)).text(), id)
    expect(text).not.toContain(secret); expect(text).not.toContain(heard.code)
    await page.reload(); await inspect(page, 'lockdown-final')
    for (const box of await page.locator('.options input[type=checkbox]').all()) await box.check()
    await page.getByRole('button', { name: 'Activate lockdown' }).click()
    await expect(page.getByRole('heading', { name: 'Your lockdown is active' })).toBeVisible()
    await expect(page.locator('main')).toContainText('Porn and adult websites, Reddit, Installing apps, Account changes'); await expect(page.getByText('24 hours a day, every day')).toBeVisible()
    await inspect(page, 'lockdown-active')
  })
  await later(id)
  page.on('response', async (r) => { bodies.push(await r.text().catch(() => '')) })
  await test.step('2 AM: nothing here gives it back', async () => {
    await page.reload(); await page.goto('/dashboard'); await inspect(page, 'lockdown-dashboard'); expect(await page.locator('main').innerText()).not.toMatch(old)
    await page.goto('/devices/' + id); expect(await page.locator('main').innerText()).not.toMatch(old)
    const other = await (await browser.newContext()).newPage()
    await signIn(other, email); await other.getByRole('link', { name: 'My iPhone', exact: true }).click()
    await expect(other.getByRole('heading', { name: 'Your lockdown is active' })).toBeVisible(); await other.close()
    const key = { apikey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', 'content-type': 'application/json' }
    const auth = await (await fetch('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { method: 'POST', headers: key, body: JSON.stringify({ email, password: login }) })).json()
    const ask = async (op: string, args = {}) => (await (await fetch('http://127.0.0.1:54321/rest/v1/rpc/ts_api', { method: 'POST', headers: { ...key, authorization: 'Bearer ' + auth.access_token }, body: JSON.stringify({ op, args: { id, ...args } }) })).json()).hint
    expect(await ask('reveal')).toBe('still_locked')
    for (const [op, args] of [['account', {}], ['account_ready', { confirmed: true }], ['setup_wrong', {}], ['change_mind', {}], ['emergency', { reason: 'fault', note: 'Something is broken' }], ['proof', {}], ['issue', { voice: '2' }], ['interrupted', {}], ['resolve', { answer: 'show' }], ['extend', { days: 1 }], ['complete', { confirmed: true }], ['restart', {}], ['remove', { confirmed: true }], ['delete_account', {}]] as const)
      expect([op, await ask(op, args)]).toEqual([op, expect.stringMatching(/./)])
  })
  await test.step('the one way to stop takes three days, and can be cancelled', async () => {
    await page.getByText('Get help or stop early').click()
    await page.getByText('I’ve changed my mind').click(); await inspect(page, 'lockdown-stop')
    await page.getByRole('button', { name: 'Start the 72-hour wait' }).click()
    await expect(page.getByRole('heading', { name: 'You asked to stop early' })).toBeVisible()
    await expect(page.getByRole('button', { name: /open my passcode/ })).toHaveCount(0)
    await page.getByText('Something is wrong').click(); await page.getByText('Work or travel').click()
    await page.getByLabel(/Tell us in a sentence/).fill('My bank app is blocked')
    await page.getByRole('button', { name: 'Ask a person to look' }).click()
    await expect(page.getByRole('heading', { name: 'A person will read your request' })).toBeVisible(); await inspect(page, 'lockdown-urgent')
    await page.getByRole('button', { name: 'Cancel and keep going' }).click()
    await expect(page.getByText('Get help or stop early')).toBeVisible()
  })
  await db.query(`update ts_private.entitlements set status = 'canceled', period_end = now() - interval '1 day' where user_id = (select id from auth.users where email = $1)`, [email])
  await test.step('nothing leaked while it ran', async () => {
    expect(bodies.length).toBeGreaterThan(0)
    expect(bodies.some((b) => b.includes(secret))).toBe(false)
    for (const list of [urls, logs]) expect(list.some((x) => x.includes(secret))).toBe(false)
    expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toContain(secret)
  })
  await test.step('on the date both come back, without a plan', async () => {
    await endNow(id); await page.reload()
    await expect(page.getByRole('heading', { name: 'Your lockdown is complete' })).toBeVisible(); await inspect(page, 'lockdown-ended')
    await page.getByRole('button', { name: 'Get my passcode' }).click()
    expect(await readCode(page)).toBe(heard.code)
    await expect(page.getByTestId('password')).toHaveText(secret); await inspect(page, 'lockdown-revealed')
  })
})
test('stopping halfway asks about 1234, and nothing is lost', async ({ page }) => {
  test.setTimeout(240_000)
  const { id, secret } = await setUp(page)
  const one = await hearPasscode(page, { finish: false })
  await page.getByRole('button', { name: 'I made a mistake' }).click()
  await expect(page.getByText('Does 1234 still open it?')).toBeVisible(); await inspect(page, 'lockdown-interrupted')
  await page.getByText('Yes', { exact: true }).click(); await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Check your sound' })).toBeVisible()
  const two = await hearPasscode(page, { title: /Add your second Apple Account/ })
  expect(two.code).not.toBe(one.code); expect(await check(page)).toBe(two.code)
  await page.getByRole('button', { name: 'Something isn’t right' }).click()
  await page.getByText('I’m not sure, or I want to stop').click()
  await page.getByRole('button', { name: 'Show my passcode' }).click()
  await expect(page.getByText('No lockdown has started.')).toBeVisible()
  expect(await readCode(page)).toBe(two.code); await expect(page.getByTestId('password')).toHaveText(secret)
  // Starting again: the account exists already, so they change its password instead of making another.
  await page.getByRole('checkbox', { name: /The passcode is off/ }).check(); await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('checkbox', { name: /I no longer need/ }).check(); await page.getByRole('button', { name: 'Start a new lockdown' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('checkbox', { name: /This is my own device/ }).check(); await page.getByRole('button', { name: 'Start setting up' }).click()
  await page.getByRole('button', { name: 'Show the password' }).click()
  await expect(page.getByRole('heading', { name: 'Use your second Apple Account again' })).toBeVisible()
  await expect(page.getByTestId('password')).not.toHaveText(secret); await expect(page.getByText(secret)).toBeVisible()
  expect(page.url()).toContain(id)
})
test('keeping going stops where the saved file opens', async ({ page }) => {
  test.setTimeout(240_000)
  const { id } = await setUp(page)
  await hearPasscode(page, { title: /Add your second Apple Account/ }); await check(page); await activate(page)
  await endNow(id); await page.reload()
  await page.getByRole('button', { name: 'Extend my lockdown' }).click()
  await expect(page.getByText(/You can add up to \d+ days, because your sealed file opens after that/)).toBeVisible()
  await expect(page.getByRole('button', { name: '30 days', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '1 day', exact: true }).click()
  await page.getByRole('button', { name: 'Extend by 1 day' }).click()
  await expect(page.getByRole('heading', { name: 'Your lockdown is active' })).toBeVisible()
})
test('the setup screen ends with a plan, which survives opening the email in another browser, and leads to payment', async ({ page, browser }) => {
  const email = address(), button = page.getByRole('button', { name: /^Continue/ }), radio = (name: RegExp) => page.getByRole('radio', { name })
  await page.goto('/start')
  await expect(radio(/^Annual, US\$10 a month/)).toBeChecked(); await expect(page.getByText('Free for 7 days, then US$120 every year.')).toBeVisible(); await expect(page.getByText('You can get a full refund within 7 days')).toBeVisible()
  await inspect(page, 'start-plans')
  // A length the plan can't cover is never sold.
  await radio(/^Monthly, US\$20 a month/).check(); await page.getByRole('button', { name: '60 days', exact: true }).click()
  await expect(radio(/^Monthly/)).toBeDisabled(); await expect(radio(/^Annual/)).toBeChecked(); await expect(page.getByText('it can’t cover 60 days')).toBeVisible()
  await expect(page.getByText('The free trial covers a lockdown of up to 7 days. To start with 60 days, choose “Pay today instead”')).toBeVisible()
  await page.getByRole('button', { name: '7 days', exact: true }).click(); await expect(radio(/^Monthly/)).toBeChecked()
  // Nor is anything for a device we don't support.
  await page.locator('label', { hasText: /^iPad$/ }).click(); await expect(radio(/^Monthly/)).toHaveCount(0); await expect(button).toHaveText('Continue')
  await page.locator('label', { hasText: /^iPhone$/ }).click(); await page.getByRole('slider').fill('8'); await expect(button).toHaveText('Continue to sign up'); await button.click()
  await expect(page).toHaveURL('/signup?next=' + encodeURIComponent('/pricing?plan=monthly')); await expect(page.getByText('Your trial starts after you confirm your email.')).toBeVisible(); await expect(page.getByText('Monthly, US$20 a month.')).toBeVisible()
  await inspect(page, 'signup-plan')
  await page.getByRole('link', { name: 'Change it' }).click(); await expect(page.locator('.bigdays')).toHaveText('8 days')
  await radio(/^Monthly/).check(); await button.click(); await expect(page.getByText('Your trial starts after you confirm your email.')).toBeVisible()
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  const other = await (await browser.newContext()).newPage()
  await other.goto(await mail(email, /Confirm/)); await expect(other).toHaveURL('/pricing?plan=monthly')
  await expect(other.getByRole('heading', { name: 'Your plan' })).toBeVisible(); await inspect(other, 'pricing-chosen')
  expect((await db.query('select raw_user_meta_data d from auth.users where email = $1', [email])).rows[0].d.plan ?? null).toBeNull()
  // Someone signed in without a plan goes straight from the setup screen to payment.
  await other.goto('/start'); await expect(other.getByRole('button', { name: 'Start my free trial' })).toBeVisible()
  // Someone who wants longer than the trial covers can pay on the first day.
  await other.getByRole('button', { name: '30 days', exact: true }).click(); await other.getByRole('radio', { name: /^Monthly/ }).check(); await other.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(other).toHaveURL('/pricing?plan=monthly'); await other.getByRole('button', { name: 'Pay today instead' }).click()
  await other.getByRole('link', { name: 'Pay', exact: true }).click(); await expect(other.getByText('Your plan is ready')).toBeVisible()
  await other.goto('/start'); await expect(other.getByRole('radio', { name: /^Annual/ })).toHaveCount(0); await expect(other.getByText('Your plan covers up to 30 days')).toBeVisible()
  await other.context().close()
})
test('someone signed in without a plan pays from the setup screen, and the setup is still there after', async ({ page }) => {
  await member(page, null); await page.goto('/start'); await page.getByRole('checkbox', { name: /^Reddit/ }).check()
  await page.getByRole('button', { name: 'Start my free trial' }).click(); await page.getByRole('link', { name: 'Pay', exact: true }).click()
  await page.getByRole('link', { name: 'Add your first device' }).click()
  await page.getByLabel(/^Name/).fill('My iPhone'); await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Check your lockdown' })).toBeVisible(); await expect(page.getByText(/Porn and adult websites, Reddit/)).toBeVisible()
})
test('the first screen of a phone says what it is, what it costs and what to press, above the ad notice', async ({ page, context }) => {
  await context.route('http://localhost:3100/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-vercel-ip-country': 'CA', 'x-vercel-ip-country-region': 'ON' } }))
  await context.route('https://connect.facebook.net/**', (r) => r.fulfill({ body: '' }))
  await page.setViewportSize({ width: 393, height: 660 }); await page.goto('/')
  const notice = page.getByRole('complementary', { name: 'Ad measurement' }), price = page.getByText('Free for 7 days. Then from US$10/month, billed annually at US$120.')
  await expect(page.getByText('Porn blocker for iPhone', { exact: true })).toBeInViewport()
  await page.screenshot({ path: 'test-results/first-393.png' })
  const top = async () => (await notice.boundingBox())!.y, end = async (l: Locator) => { const b = (await l.boundingBox())!; return b.y + b.height }
  expect(await end(price)).toBeLessThanOrEqual(await top())
  // The smallest iPhone that runs these versions still shows the button whole.
  await page.setViewportSize({ width: 375, height: 553 }); await page.screenshot({ path: 'test-results/first-375.png' })
  expect(await end(page.locator('.pitch').getByRole('link', { name: 'Block porn on my iPhone' }))).toBeLessThanOrEqual(await top())
  await inspect(page, 'home-first')
})
