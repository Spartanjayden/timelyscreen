import type { faq } from '@/lib/faq'
export const Questions = ({ of }: { of: typeof faq }) => <div>{of.map((x) => (
  <details key={x.q}><summary>{x.q}</summary><p>{x.a}{x.link && <> <a href={x.link[0]}>{x.link[1]}</a>.</>}</p></details>
))}</div>
