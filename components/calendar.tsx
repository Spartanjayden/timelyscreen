import { X } from './logo'

const day = 864e5
/** Crossed-off days. Each square is 24 hours from the moment the commitment started. */
export function Calendar({ from, to, now }: { from: string; to: string; now: string }) {
  const total = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / day))
  const past = Math.min(total, Math.max(0, Math.floor((Date.parse(now) - Date.parse(from)) / day)))
  return (
    <div className={'cal' + (total > 90 ? ' fine' : '')} role="img" aria-label={`${past} of ${total} days crossed off`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < past ? 'done' : i === past ? 'today' : undefined}>{i + 1}{i < past && <X n={i} />}</span>)}
    </div>
  )
}
