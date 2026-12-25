// Redraws every logo file and picture from lib/brand.ts: node scripts/build-brand.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const at = (p) => new URL('../' + p, import.meta.url), src = readFileSync(at('lib/brand.ts'), 'utf8')
const letters = src.match(/letters =\s*'([^']+)'/)[1], strokes = [...src.matchAll(/^ {2}'(M[^']+)',$/gm)].map((m) => m[1]), alt = src.match(/preview: '([^']+)'/)[1]
const ink = '#0e0d0c', paper = '#fbf9f5', red = '#ff3b1d', ns = 'xmlns="http://www.w3.org/2000/svg"'
const pair = (x, color = red) => strokes.slice(0, 2).map((d, i) => `<path transform="translate(${x + i * 102} 0)" d="${d}" fill="${color}"/>`).join('')
const word = (color, x = red) => `<svg ${ns} viewBox="0 -8 627 116"><path d="${letters}" fill="${color}"/>${pair(422, x)}</svg>`
const xx = `<svg ${ns} viewBox="-2 -8 211 116">${pair(0)}</svg>`
const cut = (w) => `<span class="cut">${w}<svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 9 99 2 100 10 1 17Z" fill="${red}"/></svg></span>`
mkdirSync(at('brand/social'), { recursive: true })
writeFileSync(at('brand/detoxx-on-light.svg'), word(ink)); writeFileSync(at('brand/detoxx-on-dark.svg'), word(paper)); writeFileSync(at('brand/xx.svg'), xx)
writeFileSync(at('app/icon.svg'), `<svg ${ns} viewBox="0 0 64 64"><rect width="64" height="64" fill="${ink}"/><g transform="translate(3 17.5) scale(.287)">${pair(0)}</g></svg>`)
writeFileSync(at('app/opengraph-image.alt.txt'), alt)

const font = readFileSync(at('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).toString('base64')
const css = `@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}*{margin:0;box-sizing:border-box}
body{background:${ink};color:${paper};font-family:A}svg{display:block}.big{white-space:nowrap;font-weight:850;font-stretch:72%;line-height:.9;letter-spacing:-.02em;text-transform:uppercase}
.cut{position:relative;display:inline-block}.cut svg{position:absolute;left:-3%;top:36%;width:106%;height:26%}.c{display:grid;place-items:center}
.post{padding:84px;height:1350px;display:flex;flex-direction:column;justify-content:space-between}.post p{font-size:46px;line-height:1.3;max-width:19em}.foot{display:flex;justify-content:space-between;align-items:end}`
const logo = (w, color = paper, x) => `<div style="width:${w}px">${word(color, x)}</div>`
const post = (head, size, text, bg = ink, fg = paper, x = red) => `<div class="post" style="background:${bg};color:${fg}">${logo(330, fg, x)}<div class="big" style="font-size:${size}px">${head}</div><p>${text}</p></div>`
const browser = await chromium.launch()
async function draw(file, width, height, html) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<style>${css}</style>${html}`); await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: at(file).pathname }); await page.close()
}
await draw('app/opengraph-image.png', 1200, 630, `<div style="padding:60px 72px;height:630px;display:flex;flex-direction:column;justify-content:space-between">${logo(250)}<div class="big" style="font-size:150px">Decide at 1 PM.<br>Stick to it<br>at 1 AM.</div></div>`)
await draw('app/apple-icon.png', 180, 180, `<div class="c" style="height:180px"><div style="width:136px">${xx}</div></div>`)
await draw('brand/social/profile.png', 1080, 1080, `<div class="c" style="height:1080px"><div style="width:600px"><svg ${ns} viewBox="0 -4 417 330"><path d="${letters}" fill="${paper}"/><g transform="translate(2 122) scale(2.03 1.9)">${pair(0)}</g></svg></div></div>`)
await draw('brand/social/cover.png', 1640, 720, `<div class="c" style="height:720px;text-align:center"><div style="display:grid;gap:56px;justify-items:center">${logo(560)}<div class="big" style="font-size:86px">Decide at 1 PM.<br>Stick to it at 1 AM.</div></div></div>`)
await draw('brand/social/post-1.png', 1080, 1350, post(`Easy<br>to set.<br>Easy to<br>${cut('undo')}.`, 236, 'Screen Time asks for four digits. The trouble is that you picked them.'))
await draw('brand/social/post-2.png', 1080, 1350, post('Decide<br>at 1 PM.<br>Stick to it<br>at 1 AM.', 200, 'A randomized passcode, held until the date you choose. How firm it is depends on the mode you pick.', '#f1ebe0', ink))
await draw('brand/social/post-3.png', 1080, 1350, post(`Nothing to<br>install.<br>Nothing to<br>${cut('uninstall')}.`, 186, 'It uses the settings already on your iPhone, iPad and Mac.'))
await browser.close()
