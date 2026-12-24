import { notFound } from 'next/navigation'
import { articles } from '@/lib/articles'
import { page } from '@/lib/seo'

type P = { params: Promise<{ slug: string }> }
const find = async (p: P['params']) => { const { slug } = await p; return articles.find((a) => a.slug === slug) }
export async function generateMetadata({ params }: P) { const a = await find(params); return a ? page(a.title, a.summary, '/guides/' + a.slug) : {} }
export default async function Guide({ params }: P) {
  const a = await find(params)
  if (!a) notFound()
  return (
    <main id="main"><article className="narrow prose">
      <p><a href="/guides">All guides</a></p>
      <h1>{a.title}</h1>
      {a.body.map((b, i) => typeof b === 'string' ? <p key={i}>{b}</p> : 'h' in b ? <h2 key={i}>{b.h}</h2> : 'list' in b ? <ul key={i}>{b.list.map((x) => <li key={x}>{x}</li>)}</ul> : <ol key={i}>{b.steps.map((x) => <li key={x}>{x}</li>)}</ol>)}
      <p className="soft small">Last reviewed {a.checked}.</p>
    </article></main>
  )
}
