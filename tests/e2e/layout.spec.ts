import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { addDevice, db, member, passPractice } from './helpers'

// Every screen at phone, tablet and laptop sizes: nothing overflows, and no accessibility faults.
// Set SHOTS to a folder to keep a picture of each.
const sizes = [['320', 320, 640], ['375', 375, 667], ['390', 390, 844], ['430', 430, 932], ['768', 768, 1024], ['1024', 1024, 768], ['1440', 1440, 900], ['1920', 1920, 1080]] as const
async function inspect(page: Page, name: string) {
  for (const [size, width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(wide, `${name} overflows at ${size}`).toBeLessThanOrEqual(0)
    if (process.env.SHOTS && (width === 390 || width === 1440)) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${size}.png`, fullPage: true })
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    // A resize can slide a button out from under the pointer. Its fade starts a frame later, so redraw, then wait it out.
    await page.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition && /color/.test(a.transitionProperty)).map((a) => a.finished))
    })
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${name} at ${width}: ${v.id} ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  }
}
test('public pages', async ({ page }) => {
  for (const p of ['/', '/start', '/pricing', '/login', '/signup', '/signup?sent=a@example.test', '/forgot', '/reset', '/demo', '/voice-test', '/guides', '/guides/recovery', '/guides/limits', '/guides/first-days', '/guides/social-sites', '/guides/more-help', '/support', '/terms', '/privacy', '/nothing-here']) {
    await page.goto(p)
    await inspect(page, 'public' + p.replace(/\W+/g, '-'))
  }
})
test('choosing and guided setup', async ({ page }) => {
  test.setTimeout(240_000) // About 25 screens at every size. Firefox needs about 100 seconds.
  await member(page)
  await inspect(page, 'app-dashboard-empty')
  await page.goto('/devices/new'); await inspect(page, 'app-new')
  await addDevice(page, 'My iPhone')
  for (const box of [/Also block/, /Deleting apps/, /Time in certain/, /Hours of the day/, /Apple Account/]) await page.getByRole('checkbox', { name: box }).check()
  await page.getByLabel(/^Websites to block/).fill('example.com'); await page.keyboard.press('Enter')
  const next = page.getByRole('button', { name: 'Continue' })
  for (const step of ['limits', 'days', 'recovery', 'review']) { await inspect(page, 'choose-' + step); if (step === 'recovery') await page.getByRole('radio', { name: 'Standard' }).check(); if (step !== 'review') await next.click() }
  await page.getByRole('checkbox', { name: /This is my own/ }).check()
  await page.getByRole('button', { name: 'Start setting up' }).click()
  for (let i = 1; i < 30; i++) {
    await expect(page.getByText(/part \d of/)).toBeVisible()
    await inspect(page, 'guide-' + String(i).padStart(2, '0'))
    const box = page.getByRole('main').getByRole('checkbox'); if (await box.count()) await box.check()
    const title = await page.getByRole('heading', { level: 1 }).textContent()
    if (await page.getByRole('button', { name: 'Continue to the passcode' }).count()) { await page.getByRole('button', { name: 'Continue to the passcode' }).click(); break }
    await page.getByRole('button', { name: /^(Done, next|Continue)$/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(title!)
  }
  await page.getByRole('button', { name: 'Play test sound' }).click(); await inspect(page, 'passcode-1-sound')
  await page.getByRole('button', { name: 'Yes, clearly' }).click(); await inspect(page, 'passcode-2-practice')
  await passPractice(page); await inspect(page, 'passcode-3-prepare')
  await page.getByRole('button', { name: /^Start the/ }).click()
  await expect(page.getByRole('timer')).toBeVisible(); await inspect(page, 'passcode-4-countdown')
  await page.locator('audio').evaluate((a: HTMLAudioElement) => { a.currentTime = 50 })
  await expect(page.getByRole('heading', { name: 'Listen and tap' })).toBeVisible(); await inspect(page, 'passcode-5-listen')
})
test('every device state', async ({ page }) => {
  await member(page)
  const id = await addDevice(page, 'My iPhone')
  await addDevice(page, 'Studio Mac', 'Mac')
  const put = (sql: string) => db.query(`update ts_private.devices set ${sql} where id = $1`, [id])
  await db.query(`with s as (select vault.create_secret('0407') id) update ts_private.devices set days = 30, recovery = 'own', restrictions = '{"web":true,"install":true,"limits":45}', secret_id = s.id, issued_at = now() from s where devices.id = $1`, [id])
  for (const [name, sql] of [
    ['recovery', `status = 'recovery_required'`], ['confirm', `status = 'awaiting_confirmation'`],
    ['strict-check', `recovery = 'skip', rules = 2, proofs = 1`], ['strict-spare', `proved_at = now(), sealed = repeat('x', 200), sealed_until = now() + interval '44 days', sealed_saved_at = now()`],
    ['strict-first-hour', `status = 'active', started_at = now(), unlock_at = now() + interval '30 days'`],
    ['active', `status = 'active', started_at = now() - interval '11 days 3 hours', unlock_at = now() + interval '18 days 21 hours'`],
    ['expired', `rules = 1, unlock_at = now() - interval '1 minute'`], ['revealed', `status = 'revealed'`], ['completed', `status = 'completed', purge_after = now() + interval '7 days'`],
  ]) {
    await put(sql); await page.goto('/devices/' + id)
    if (name === 'revealed') await page.getByRole('button', { name: 'Show the passcode' }).click()
    if (name === 'strict-first-hour') for (const t of ['I set something up wrong', 'I’ve changed my mind', 'Something is wrong']) await page.getByText(t).click()
    await inspect(page, 'state-' + name)
    if (name === 'active' || name === 'expired') { await page.goto('/dashboard'); await inspect(page, 'app-dashboard-' + name) }
  }
  await page.goto('/account'); await inspect(page, 'app-account')
})
test('requests, payment trouble, support and the split password', async ({ page }) => {
  const email = await member(page)
  const id = await addDevice(page, 'My iPhone')
  const uid = (await db.query('select id from auth.users where email = $1', [email])).rows[0].id
  const see = async (path: string, name: string) => { await page.goto(path); await inspect(page, name) }
  await db.query(`with s as (select vault.create_secret('0407') id) update ts_private.devices set days = 365, recovery = 'solo', restrictions = '{"web":true}', secret_id = s.id, issued_at = now(), status = 'extended', extensions = 1, started_at = now() - interval '200 days', unlock_at = now() + interval '165 days', sealed = repeat('x', 200), sealed_until = now() + interval '180 days' from s where devices.id = $1`, [id])
  await db.query(`insert into ts_private.history(owner_id, device_id, device_name, kind, started_at, ends_at, days, done_days, extensions) select owner_id, id, name, kind, started_at, unlock_at, 372, 7, 1 from ts_private.devices where id = $1`, [id])
  await see('/devices/' + id, 'state-extended')
  await db.query(`insert into ts_private.emergencies(device_id, owner_id, reason, token_hash) values ($1, $2, 'health', 'x')`, [id, uid])
  await see('/devices/' + id, 'emergency-confirm'); await see(`/devices/${id}/emergency?token=abc`, 'emergency-link')
  await db.query(`update ts_private.emergencies set confirmed_at = now(), release_at = now() + interval '1 day' where device_id = $1`, [id]); await see('/devices/' + id, 'emergency-waiting')
  await db.query(`update ts_private.emergencies set release_at = 'infinity', note = 'The bank app is blocked' where device_id = $1`, [id]); await see('/devices/' + id, 'emergency-review')
  await db.query(`insert into ts_private.operators(user_id) values ($1)`, [uid]); 
  await page.goto('/support'); await page.getByLabel('Your message').fill('Something looks different on my iPhone.'); await page.getByRole('button', { name: 'Send message' }).click(); await expect(page.getByText(/Your reference is/)).toBeVisible()
  await see('/support', 'support-ticket')
  await page.goto('/operator'); for (const d of await page.locator('summary', { hasText: email }).all()) await d.click(); await inspect(page, 'operator')
  await db.query(`update ts_private.emergencies set release_at = now() - interval '1 minute' where device_id = $1`, [id]); await see('/devices/' + id, 'emergency-open')
  await db.query(`update ts_private.entitlements set status = 'past_due' where user_id = $1`, [uid]); await see('/dashboard', 'dashboard-past-due'); await see('/account', 'account-past-due')
  await db.query(`update ts_private.entitlements set status = 'canceled', period_end = now() - interval '9 days' where user_id = $1`, [uid]); await see('/dashboard', 'dashboard-cancelled')
})
test('the assessment, step by step', async ({ page }) => {
  await page.goto('/start'); await page.getByRole('button', { name: 'Start' }).click()
  for (let i = 1; i <= 8; i++) { if (i === 1 || i === 8) await inspect(page, 'start-' + i); await page.locator('.option').first().click(); await page.getByRole('button', { name: 'Continue' }).click() }
  await inspect(page, 'start-result')
})
