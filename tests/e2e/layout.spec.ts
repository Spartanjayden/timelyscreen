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
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${name} at ${width}: ${v.id} ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  }
}
test('public pages', async ({ page }) => {
  for (const p of ['/', '/start', '/pricing', '/login', '/signup', '/signup?sent=a@example.test', '/forgot', '/reset', '/demo', '/guides', '/guides/limits', '/guides/first-days', '/guides/more-help', '/support', '/terms', '/privacy', '/nothing-here']) {
    await page.goto(p)
    await inspect(page, 'public' + p.replace(/\W+/g, '-'))
  }
})
test('choosing and guided setup', async ({ page }) => {
  await member(page)
  await inspect(page, 'app-dashboard-empty')
  await page.goto('/devices/new'); await inspect(page, 'app-new')
  await addDevice(page, 'My iPhone')
  for (const box of [/Also block/, /Deleting apps/, /Time in certain/, /Hours of the day/, /Apple Account/]) await page.getByRole('checkbox', { name: box }).check()
  await page.getByLabel(/^Websites to block/).fill('example.com'); await page.keyboard.press('Enter')
  const next = page.getByRole('button', { name: 'Continue' })
  for (const step of ['limits', 'days', 'recovery', 'review']) { await inspect(page, 'choose-' + step); if (step !== 'review') await next.click() }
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
    ['active', `status = 'active', started_at = now() - interval '11 days 3 hours', unlock_at = now() + interval '18 days 21 hours'`],
    ['expired', `unlock_at = now() - interval '1 minute'`], ['revealed', `status = 'revealed'`], ['completed', `status = 'completed', purge_after = now() + interval '7 days'`],
  ]) {
    await put(sql); await page.goto('/devices/' + id)
    if (name === 'revealed') await page.getByRole('button', { name: 'Show the passcode' }).click()
    await inspect(page, 'state-' + name)
    if (name === 'active' || name === 'expired') { await page.goto('/dashboard'); await inspect(page, 'app-dashboard-' + name) }
  }
  await page.goto('/account'); await inspect(page, 'app-account')
})
