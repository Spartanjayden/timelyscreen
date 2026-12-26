import { adNotice, adState, pages, pixelId, type Tracked } from '@/lib/meta'
import { AdButtons } from './ad-buttons'
import { Visit } from './visit'

/** Asks where the law wants a yes first, and counts the visit once it is allowed. */
export async function Ads({ page }: { page: Tracked }) {
  const state = await adState()
  if (state === 'yes') return <><Visit pixel={pages[page] ? pixelId : null} page={page} />{await adNotice() && <aside className="consent" aria-label="Ad measurement"><div className="wrap small">
    <p><b>We tell Meta that you visited.</b> It helps us measure our ads. We never share your setup. <a href="/privacy#ads">What we send</a></p>
    <AdButtons on />
  </div></aside>}</>
  if (state !== 'ask') return null
  return <aside className="consent" aria-label="Ad measurement"><div className="wrap small">
    <p><b>May we tell Meta that you visited?</b> It helps us measure our ads. We never share your setup. <a href="/privacy#ads">What we send</a></p>
    <AdButtons />
  </div></aside>
}
