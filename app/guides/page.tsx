import { articles } from '@/lib/articles'
import { page } from '@/lib/seo'

export const metadata = page('Guides', 'Guides to blocking porn with Screen Time, getting your passcode back, and what the block can’t stop.', '/guides')
export default function Guides() {
  return (
    <main id="main"><div className="narrow stack">
      <h1>Guides</h1>
      <div className="guides">{articles.map((a) => <a key={a.slug} href={'/guides/' + a.slug}><b>{a.title}</b><span className="soft">{a.summary}</span></a>)}</div>
    </div></main>
  )
}
