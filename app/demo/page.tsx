import { Ads } from '@/components/ads'
import { Practice } from '@/components/practice'
import { page } from '@/lib/seo'

export const metadata = page('Try the passcode', 'Enter a made-up code by ear and see how much of it you remember. Nothing on your device changes.', '/demo')
export default function Demo() {
  return (
    <main id="main"><Ads page="/demo" /><div className="narrow stack">
      <div className="stack tight"><h1>Try to remember it</h1><p className="soft">Turn your sound on and tap what you hear. At the end, tell us the code. It takes about two minutes, and nothing on your device changes.</p></div>
      <Practice quiz />
      <p className="soft small">Here you see the words too. The real instructions are spoken only, follow the same rules, and you tap on your own device.</p>
      <p><a href="/start">Build your setup</a> or <a href="/pricing">see prices</a>.</p>
    </div></main>
  )
}
