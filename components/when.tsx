'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { dayCount, longDate, remaining, shortDate } from '@/lib/format'

/** Dates are shown in the reader's own time zone, so they are filled in by the browser. */
export function When({ at, day }: { at: string; day?: boolean }) {
  const [s, set] = useState('')
  useEffect(() => set(day ? shortDate(at) : longDate(at)), [at, day])
  return <time dateTime={at}>{s || '…'}</time>
}

/** Counts down on the server's clock. Reaching zero only asks the server; it unlocks nothing. */
export function Remaining({ until, now, short }: { until: string; now: string; short?: boolean }) {
  const router = useRouter()
  const [ms, setMs] = useState(Date.parse(until) - Date.parse(now))
  useEffect(() => {
    const start = performance.now(), wall = Date.now(), from = Date.parse(until) - Date.parse(now)
    let asked = 0
    const tick = () => {
      // The page timer stops while a laptop sleeps, so use whichever clock moved further.
      const left = from - Math.max(performance.now() - start, Date.now() - wall)
      setMs(left)
      if (left <= 0 && Date.now() - asked > 5000) { asked = Date.now(); router.refresh() }
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [until, now, router])
  const r = remaining(ms)
  if (short) return <span className="nums">{r.days ? dayCount(r.days) + (r.hours ? `, ${r.hours} hr` : '') : r.hours ? `${r.hours} hr ${r.minutes} min` : r.minutes ? `${r.minutes} min` : 'Less than a minute'} left</span>
  return (
    <div className="time nums" role="timer" aria-label={`${dayCount(r.days)}, ${r.hours} hours and ${r.minutes} minutes left`}>
      {(['days', 'hours', 'minutes', 'seconds'] as const).map((k) => <div key={k}><b>{k === 'days' ? r[k] : String(r[k]).padStart(2, '0')}</b><span>{k}</span></div>)}
    </div>
  )
}
