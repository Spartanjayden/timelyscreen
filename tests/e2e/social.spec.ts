import { expect, test, type Page } from '@playwright/test'
import { address, db, mail, member, password, signIn } from './helpers'
import { inspect } from './inspect'

/** Follows the real button to the real auth server, and answers for Google or Apple with this email. Null means they pressed Cancel. */
const answer = async (page: Page, email: string | null, stop?: (link: string) => void) => {
  await page.route(/127\.0\.0\.1:54321\/auth\/v1\/authorize\?/, async (r) => {
    expect(r.request().url()).toMatch(/provider=(google|apple)&/)
    const sent = await r.fetch({ url: r.request().url().replace(/provider=\w+/, 'provider=keycloak'), maxRedirects: 0 })
    const q = new URL(sent.headers().location).searchParams, back = new URL(q.get('redirect_uri')!)
    back.searchParams.set('state', q.get('state')!)
    if (email) back.searchParams.set('code', Buffer.from(email).toString('base64url')); else back.searchParams.set('error', 'access_denied')
    if (stop) { stop((await r.fetch({ url: back.href, maxRedirects: 0 })).headers().location); return r.abort() }
    return r.fulfill({ status: 302, headers: { location: back.href } })
  })
}
const account = async (email: string) => (await db.query('select raw_user_meta_data as meta, raw_app_meta_data as app from auth.users where email = $1', [email])).rows

test('a new person can join with Google, says they are an adult, and keeps the plan they chose', async ({ page }) => {
  const email = address(); await answer(page, email)
  await page.goto('/pricing'); await page.getByRole('button', { name: 'Try monthly free' }).click()
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByRole('heading', { name: 'Finish creating your account' })).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()
  await inspect(page, 'welcome')
  // Nothing opens until they agree, by any address, and nothing is recorded as agreed.
  for (const p of ['/dashboard', '/account', '/devices/new', '/pricing']) { await page.goto(p); await expect(page).toHaveURL(/\/welcome\?next=/) }
  expect((await account(email))[0].meta.agreed).toBeUndefined()
  await page.goto('/welcome?next=' + encodeURIComponent('/pricing?plan=monthly'))
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/pricing?plan=monthly')
  expect((await account(email))[0].meta.agreed).toBeTruthy()
  // Later visits go straight in.
  await page.goto('/account'); await page.getByRole('button', { name: 'Sign out' }).click(); await expect(page).toHaveURL('/')
  await page.goto('/login?next=/account'); await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page).toHaveURL('/account')
})
test('someone with an account gets the same one, whichever button they use, and their password still works', async ({ page, browser }) => {
  const email = await member(page); await page.goto('/account')
  const id = (await db.query('select id from auth.users where email = $1', [email])).rows[0].id
  const other = await (await browser.newContext()).newPage(); await answer(other, email)
  await other.goto('/login'); await other.getByRole('button', { name: 'Continue with Apple' }).click()
  await expect(other).toHaveURL('/dashboard')
  const rows = (await db.query('select id from auth.users where email = $1', [email])).rows
  expect(rows).toEqual([{ id }])
  const third = await (await browser.newContext()).newPage(); await signIn(third, email); await expect(third).toHaveURL('/dashboard')
})
test('someone who joined with a button can add a password, so losing it does not lose their passcodes', async ({ page, browser }) => {
  const email = address(); await answer(page, email)
  await page.goto('/signup'); await page.getByRole('button', { name: 'Continue with Apple' }).click()
  await page.getByRole('checkbox', { name: /I am an adult/ }).check(); await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/dashboard')
  const other = await (await browser.newContext()).newPage()
  await other.goto('/forgot'); await other.getByLabel('Email').fill(email); await other.getByRole('button', { name: 'Send reset link' }).click()
  await other.goto(await mail(email, /Reset/)); await other.getByLabel('New password').fill(password); await other.getByRole('button', { name: 'Save password' }).click()
  await expect(other).toHaveURL('/dashboard')
})
test('cancelling, a stolen link and a made-up provider all end at sign in', async ({ page, browser }) => {
  await answer(page, null)
  await page.goto('/login?next=/account'); await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByText('You didn’t finish signing in.')).toBeVisible(); await expect(page).toHaveURL(/next=%2Faccount/)
  await inspect(page, 'login-buttons')
  await page.goto('/auth/callback?code=made-up'); await expect(page.getByText('That didn’t work.')).toBeVisible()
  // The code is tied to the browser that asked, and nobody is sent to another site.
  const victim = await (await browser.newContext()).newPage(); let link = ''
  await page.unrouteAll(); await answer(page, address(), (l) => { link = l })
  await page.goto('/login'); await page.getByRole('button', { name: 'Continue with Google' }).click(); await expect.poll(() => link).toContain('code=')
  await victim.goto(link); await expect(victim.getByText('That didn’t work.')).toBeVisible()
  await victim.goto('/auth/callback?next=https://evil.example'); await expect(victim).toHaveURL(/localhost:3100\/login/)
  await page.goto('/login')
  await page.locator('input[name=provider]').first().evaluate((e) => { (e as HTMLInputElement).value = 'keycloak' })
  await page.getByRole('button', { name: 'Continue with Google' }).click(); await expect(page).toHaveURL(/\/login/)
})
test('whoever signed up first with an address they do not own is locked out when its owner joins', async ({ page, browser }) => {
  const email = address()
  const r = await fetch('http://127.0.0.1:54321/auth/v1/signup', { method: 'POST', headers: { apikey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', 'content-type': 'application/json' }, body: JSON.stringify({ email, password, data: { agreed: 'by someone else' } }) })
  expect(r.ok).toBe(true)
  await answer(page, email); await page.goto('/login'); await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByRole('heading', { name: 'Finish creating your account' })).toBeVisible()
  const other = await (await browser.newContext()).newPage(); await signIn(other, email)
  await expect(other.getByText('don’t match')).toBeVisible()
})
