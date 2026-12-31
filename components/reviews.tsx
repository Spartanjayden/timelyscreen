import { reviewNote, reviews } from '@/lib/reviews'

/** Nothing at all until there is a real review, and a line saying how those people came to use it. */
export const Reviews = () => reviews.length > 0 && reviewNote ? <section className="said" id="reviews" aria-labelledby="said-h"><div className="wrap">
  <h2 id="said-h">What testers say</h2>
  <ul>{reviews.map((r) => <li key={r.name + r.topic}><h3>{r.topic}</h3><blockquote>“{r.quote}”</blockquote><p>{r.name}, {r.about}</p></li>)}</ul>
  <p className="small">{reviewNote}</p>
</div></section> : null
