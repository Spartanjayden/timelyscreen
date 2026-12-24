import { articles } from '@/lib/articles'
import { page } from '@/lib/seo'

export const metadata = page('Guides', 'Plain guides to Screen Time limits, recovery and passcodes on iPhone, iPad and Mac.', '/guides')
export default function Guides() {
  return (
    <main id="main"><div className="narrow stack">
      <h1>Guides</h1>
      <div className="guides">{articles.map((a) => <a key={a.slug} href={'/guides/' + a.slug}><b>{a.title}</b><span className="soft">{a.summary}</span></a>)}</div>
    </div></main>
  )
}
