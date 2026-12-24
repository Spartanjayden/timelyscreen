import { brand, letters, strokes } from '@/lib/brand'

const pair = (from: number) => strokes.slice(0, 2).map((d, i) => <path key={i} d={d} transform={`translate(${from + i * 102} 0)`} />)

/** DETO in the text colour, XX in red. */
export const Wordmark = ({ height = 22 }: { height?: number }) => (
  <svg className="wordmark" height={height} viewBox="0 -8 627 116" role="img" aria-label={brand.name}>
    <path d={letters} fill="currentColor" /><g fill="var(--red)">{pair(422)}</g>
  </svg>
)
/** The mark on its own: two crossings-out. */
export const Marks = ({ height, label }: { height?: number; label?: string }) => (
  <svg className="marks" height={height} viewBox="-2 -8 211 116" fill="currentColor" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>{pair(0)}</svg>
)
/** One struck day. `n` picks which of the three cuts to use, so that rows never look stamped. */
export const X = ({ n = 0 }: { n?: number }) => (
  <svg className="x" viewBox="-2 -8 105 116" fill="currentColor" aria-hidden="true"><path d={strokes[n % 3]} /></svg>
)
