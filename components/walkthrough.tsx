'use client'
import { useRef, useState } from 'react'
import { Delete, Hourglass } from 'lucide-react'
import { DeviceScreen } from './ui'

/**
 * One night, from a closed app to the 72 hour wait. The settings screen is the one from our guide, and the
 * DETOXX screens carry the words of components/lockdown.tsx and components/emergency.tsx: change them together.
 * Everything here is an example. Nothing is sent, and no real code exists.
 */
const scenes = [
  ['The app closes.', 'It’s past the limit you set that afternoon. Asking for more time needs a passcode.'],
  ['You try Settings.', 'Opening your restrictions needs the Screen Time passcode too. So does switching them off.'],
  ['It wants the code.', 'Go on, try one. You typed the real one yourself, but you were busy following a voice, and nobody showed it to you.'],
  ['You ask DETOXX.', 'We hold the code until your date. This page won’t show it to you either.'],
  ['You ask to stop.', 'You always can. You don’t have to explain yourself.'],
  ['It takes 72 hours.', 'Then you have 12 hours to open it, or let it pass. If something is really wrong, a person can open it sooner.'],
]
export function Walkthrough() {
  const [at, setAt] = useState(0)
  const [typed, setTyped] = useState('')
  const [tries, setTries] = useState(0)
  const title = useRef<HTMLHeadingElement>(null)
  const go = (n: number) => { setAt(n); setTyped(''); if (n === 0) setTries(0); title.current?.focus({ preventScroll: true }) }
  const next = () => go(at + 1), last = at === scenes.length - 1
  const tap = (k: string) => {
    const now = k === 'x' ? typed.slice(0, -1) : typed + k
    if (now.length === 4) { setTries(tries + 1); setTyped('') } else setTyped(now)
  }
  return <div className="walk">
    <div className="say">
      <p className="nums">1:3{6 + Math.floor(at / 2)} AM</p>
      <h3 tabIndex={-1} ref={title}>{scenes[at][0]}</h3>
      <p>{scenes[at][1]}</p>
    </div>
    <div className="handset" key={at}>
      {at === 0 && <div className="shut"><Hourglass size={54} strokeWidth={1.4} aria-hidden="true" /><b>Time Limit</b><p>You’ve reached your limit on this app.</p><span /><i>OK</i><button type="button" onClick={next}>Ask For More Time</button></div>}
      {at === 1 && <button type="button" className="whole" aria-label="Open Content & Privacy Restrictions" onClick={next}><DeviceScreen kind="iphone" screen={{ title: 'Screen Time', back: 'Settings', rows: ['App & Website Activity', 'Downtime', 'App Limits', 'Always Allowed', 'Content & Privacy Restrictions', 'Change Screen Time Passcode'].map((label) => ({ label, tap: label.startsWith('Content') })) }} /></button>}
      {at === 2 && <div className="ask"><b>Enter Screen Time Passcode</b>
        <div className="dots" role="img" aria-label={`${typed.length} of 4 digits entered`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < typed.length ? 'on' : ''} />)}</div>
        <p role="status">{tries > 0 && `Wrong passcode. ${tries} failed ${tries === 1 ? 'attempt' : 'attempts'}.`}</p>
        <div className="round">{[...'123456789', '', '0', 'x'].map((k, i) => k ? <button key={k} type="button" aria-label={k === 'x' ? 'Delete' : undefined} onClick={() => tap(k)}>{k === 'x' ? <Delete size={22} /> : k}</button> : <span key={i} />)}</div>
      </div>}
      {at === 3 && <div className="ours"><small>My iPhone</small><b>Your lockdown is active</b>
        <div className="time nums">{[['6', 'days'], ['11', 'hours'], ['23', 'minutes']].map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
        <dl><dt>Ends</dt><dd>Monday, 1:00 PM</dd><dt>Blocked</dt><dd>Installing apps, Apps (30 minutes a day), Account changes</dd></dl>
        <button type="button" className="line" onClick={next}>Get help or stop early</button></div>}
      {at === 4 && <div className="ours"><b>What has happened?</b>
        <div className="tags"><i className="on">I’ve changed my mind</i><i>Someone’s safety</i><i>Health or care</i><i>Work or travel</i><i>Something isn’t working</i></div>
        <p>Three days later, you get 12 hours in which you can open your passcode. You can cancel at any time.</p>
        <button type="button" className="btn alt" onClick={next}>Start the three day wait</button></div>}
      {at === 5 && <div className="ours"><div className="note"><b>You asked to stop early</b><p>You can open it yourself from <strong>Friday, 1:38 AM</strong>, for 12 hours. If you do nothing, your lockdown carries on.</p></div>
        <button type="button" className="btn alt" onClick={() => go(0)}>Cancel and keep going</button></div>}
    </div>
    <div className="steer">
      <button type="button" className="btn alt" disabled={!at} onClick={() => go(at - 1)}>Back</button>
      <span role="img" aria-label={`Screen ${at + 1} of ${scenes.length}`}>{scenes.map((_, i) => <i key={i} className={i <= at ? 'on' : ''} />)}</span>
      {last ? <a className="btn" href="/start">Set up my lockdown</a> : <button type="button" className="btn pale" onClick={next}>Next</button>}
    </div>
  </div>
}
