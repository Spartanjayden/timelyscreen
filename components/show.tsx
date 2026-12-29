'use client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, ShieldBan } from 'lucide-react'

/**
 * From a blocked site to the passcode we hold, in under nine seconds. It plays once, when it is on screen.
 * The first picture says it all without script. Its words match components/walkthrough.tsx, and the last
 * screen is our own device page, never an alert from the phone.
 */
const scenes: [caption: string, ms: number][] = [
  ['Porn sites are blocked. DETOXX holds the passcode.', 1200],
  ['Someone opens a porn site.', 1300],
  ['The iPhone blocks it.', 1300],
  ['They tap Allow Website.', 1000],
  ['It needs the Screen Time passcode.', 1800],
  ['DETOXX holds it until the date they chose.', 1800],
]
const last = scenes.length - 1
export function Show() {
  const ref = useRef<HTMLElement>(null)
  const [at, setAt] = useState(0)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect() } }, { threshold: .6 })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => at === last ? setOn(false) : setAt(at + 1), scenes[at][1])
    return () => clearTimeout(t)
  }, [on, at])
  const done = at === last && !on
  const press = () => { if (on) return setOn(false); if (done) setAt(1); setOn(true) }
  return <figure className="show" ref={ref}>
    <div className="screen" aria-hidden="true">
      {at === 1 && <div className="web"><p>Adult website</p><i /></div>}
      {(at === 0 || at === 2 || at === 3) && <div className="shut"><ShieldBan size={44} strokeWidth={1.6} /><b>Restricted Site</b><p>You can’t open this page because it is restricted.</p><i>OK</i><em className={at === 3 ? 'on' : ''}>Allow Website</em></div>}
      {at === 4 && <div className="shut"><b>Enter Screen Time Passcode</b><div className="dots">{[0, 1, 2, 3].map((n) => <i key={n} />)}</div><div className="round">{[...'123456789', '', '0', ''].map((k, n) => <span key={n}>{k}</span>)}</div></div>}
      {at === 5 && <div className="held"><small>Your page on detoxx.ca</small><b>Your lockdown is active</b><dl><dt>Passcode</dt><dd>Held by DETOXX</dd><dt>Ends</dt><dd>Monday, 1:00 PM</dd><dt>To stop early</dt><dd>Ask, then wait 72 hours</dd></dl></div>}
    </div>
    <figcaption><p>{scenes[at][0]}</p><div><small>Illustration</small>
      <button type="button" className="link" onClick={press}>{on ? <><Pause size={16} aria-hidden /> Pause</> : done ? <><RotateCcw size={16} aria-hidden /> Replay</> : <><Play size={16} aria-hidden /> Play</>}</button></div></figcaption>
  </figure>
}
