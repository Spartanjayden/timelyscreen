import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

// Every screen at phone, tablet and laptop sizes: nothing overflows, and no accessibility faults.
// Set SHOTS to a folder to keep a picture of each.
const sizes = [['320', 320, 640], ['375', 375, 667], ['390', 390, 844], ['430', 430, 932], ['768', 768, 1024], ['1024', 1024, 768], ['1440', 1440, 900], ['1920', 1920, 1080]] as const
export async function inspect(page: Page, name: string) {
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
