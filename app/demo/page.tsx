import '../home.css'
import { Ads } from '@/components/ads'
import { Practice } from '@/components/practice'
import { Walkthrough } from '@/components/walkthrough'
import { page } from '@/lib/seo'

export const metadata = page('Demo', 'Enter a made-up passcode by voice, then see if you remember it. Nothing on your device changes.', '/demo')
export default function Demo() {
  return (
    <main id="main" className="demo"><div className="narrow stack">
      <div className="stack tight"><h1>Try it yourself</h1><p className="soft">Turn your sound on and tap what you hear, then see if you remember the passcode. It takes about two minutes, and nothing on your device changes.</p></div>
      <Practice quiz />
      <p className="soft small">In the real setup, the instructions are spoken only, and you tap on your own device.</p>
      <p><a href="/start">Get started</a> · <a href="/pricing">Pricing</a></p>
    </div>
    <section className="see" id="see" aria-labelledby="see-h"><div className="wrap">
      <div className="stack"><h2 id="see-h">What happens at 1 AM</h2><p className="small dim">An illustration. Your screens may look a little different.</p></div>
      <Walkthrough />
    </div></section><Ads page="/demo" /></main>
  )
}
