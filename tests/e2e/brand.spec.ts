import { expect, test } from '@playwright/test'
import { articles } from '../../lib/articles'
import { brand } from '../../lib/brand'

// What a shared link, a search result and an advertising reviewer would see. Everybody gets the same pages.
const pages = ['/', '/start', '/demo', '/security', '/pricing', '/guides', '/support', '/privacy', '/terms', ...articles.map((a) => '/guides/' + a.slug)]
const words = /detoxxx|porn|masturbat|nofap|nsfw|relapse|\burges?\b|addict|sexual|\bshame|reddit-x/i

test('public pages carry one name, plain words, and their own preview', async ({ page, request }) => {
  test.setTimeout(120_000)
  const titles = new Set<string>(), about = new Set<string>()
  for (const p of [...pages, '/login', '/signup', '/forgot']) {
    const html = await (await request.get(p)).text()
    expect(html.match(words)?.[0], p).toBeUndefined()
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
test('adult content filtering is named where the features are, not hidden', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#features')).toContainText('Apple’s built-in web filter limits access to adult websites.')
  await expect(page.locator('.wordmark').first()).toHaveAccessibleName('DETOXX')
})
test('no page contacts anyone else, or sets a cookie for a visitor', async ({ page, context, baseURL }) => {
  const outside: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !/^(data|blob):/.test(r.url())) outside.push(r.url()) })
  for (const p of pages) await page.goto(p + '?utm_source=facebook&fbclid=test')
  expect(outside).toEqual([]); expect(await context.cookies()).toEqual([])
})
test('the renamed guide still opens from its old address', async ({ page }) => {
  await page.goto('/guides/reddit-x'); await expect(page).toHaveURL('/guides/social-sites')
})
