import { articles } from '@/lib/articles'

export const metadata = { title: 'Guides', description: 'Plain guides to Screen Time limits, recovery and passcodes.' }
export default function Guides() {
  return (
    <main id="main"><div className="narrow stack">
      <h1>Guides</h1>
      <div className="guides">{articles.map((a) => <a key={a.slug} href={'/guides/' + a.slug}><b>{a.title}</b><span className="soft">{a.summary}</span></a>)}</div>
    </div></main>
  )
}
