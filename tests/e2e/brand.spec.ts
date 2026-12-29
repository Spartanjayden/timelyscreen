import { expect, test } from '@playwright/test'
import { articles } from '../../lib/articles'
import { brand } from '../../lib/brand'

// “Porn” is allowed since December 26, 2026: it is what the product blocks. Slang, shame and diagnoses are not.
// What a shared link, a search result and an advertising reviewer would see. Everybody gets the same pages.
const pages = ['/', '/start', '/demo', '/security', '/pricing', '/guides', '/support', '/privacy', '/terms', ...articles.map((a) => '/guides/' + a.slug)]
const words = /detoxxx|masturbat|nofap|nsfw|relapse|\burges?\b|addict|sexual|\bshame|reddit-x/i

test('public pages carry one name, plain words, and their own preview', async ({ page, request }) => {
  test.setTimeout(120_000)
  const titles = new Set<string>(), about = new Set<string>()
  for (const p of [...pages, '/login', '/signup', '/forgot']) {
    const html = await (await request.get(p)).text()
    // The owner's own line in the homepage comparison.
    expect(html.replaceAll('You have to resist the urge yourself', '').match(words)?.[0], p).toBeUndefined()
    await page.goto(p)
    const meta = (k: string) => page.locator(`meta[property="${k}"], meta[name="${k}"]`).first().getAttribute('content')
    const title = await page.title(), text = (await meta('description'))!
    expect(titles.has(title) || about.has(text), p + ' repeats a title or description').toBe(false); titles.add(title); about.add(text)
    expect(title).toContain(brand.name)
    expect(await meta('og:title')).toBe(title); expect(await meta('twitter:title')).toBe(title)
    expect(await meta('og:description')).toBe(text); expect(await meta('og:image:alt')).toBe(brand.preview)
    expect(new URL((await page.locator('link[rel=canonical]').getAttribute('href'))!).pathname).toBe(p)
  }
  await page.goto('/')
  const image = await request.get(new URL((await page.locator('meta[property="og:image"]').first().getAttribute('content'))!).pathname)
  expect(image.headers()['content-type']).toBe('image/png')
  const map = await (await request.get('/sitemap.xml')).text()
  for (const p of pages) expect(map).toContain(p === '/' ? '<loc>' : p + '</loc>')
})
test('the site says plainly what it blocks, and that no filter is perfect', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.turn')).toContainText('Your iPhone does the blocking. We hold the passcode')
  await expect(page.locator('.turn')).toContainText('harder to get around, not impossible'); await expect(page.locator('#how')).toContainText('Some sites that Apple’s filter misses')
  for (const p of pages) { await page.goto(p); expect(await page.locator('main').innerText(), p).not.toMatch(/unbreakable|impossible to (bypass|undo|get around)|can’t be bypassed|guarantee|100%|distracting|daily limit|downtime|productiv/i) }
  await expect(page.locator('.wordmark').first()).toHaveAccessibleName('DETOXX')
})
test('no page contacts anyone else, or sets a cookie for a visitor', async ({ page, context, baseURL }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !/^(data|blob):/.test(r.url())) outside.push(r.url()) })
  for (const p of pages) await page.goto(p + '?utm_source=facebook&fbclid=test')
  expect(outside).toEqual([]); expect(await context.cookies()).toEqual([])
})
test('visits are counted on public pages only, without what follows the address', async ({ page, context }) => {
  // Vercel's script exists only on Vercel. This one reports the page as theirs does, through the same filter.
  let loads = 0
  await context.route('**/_vercel/insights/script.js', (r) => { loads++; return r.fulfill({ contentType: 'text/javascript', body: `window.filter = window.vaq[0][1]; window.sent = window.filter({ type: 'pageview', url: location.href })` }) })
  const sent = () => page.evaluate(() => (window as unknown as { sent?: { url: string } }).sent?.url)
  await page.goto('/pricing?utm_source=facebook&fbclid=x&email=a@b.co'); await expect.poll(sent).toMatch(/\/pricing$/)
  const other = (path: string) => page.evaluate((p) => (window as unknown as { filter: (e: object) => unknown }).filter({ type: 'pageview', url: location.origin + p }), path)
  for (const p of ['/devices/8c1f', '/dashboard', '/account', '/login?next=/devices/8c1f', '/support', '/reset', '/auth/confirm?token_hash=x', '/operator']) expect(await other(p), p).toBeNull()
  loads = 0
  for (const p of ['/login?next=/devices/8c1f', '/support', '/forgot']) await page.goto(p, { waitUntil: 'networkidle' })
  expect(loads).toBe(0)
  await page.goto('/pricing', { referer: 'http://localhost:3100/devices/8c1f', waitUntil: 'networkidle' }); expect(loads).toBe(0)
  await page.goto('/pricing', { referer: 'http://localhost:3100/?utm_source=facebook', waitUntil: 'networkidle' }); expect(loads).toBe(1)
})
test('the renamed guide still opens from its old addresses', async ({ page }) => {
  for (const old of ['reddit-x', 'social-sites']) { await page.goto('/guides/' + old); await expect(page).toHaveURL('/guides/reddit') }
})
