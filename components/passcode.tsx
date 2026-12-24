'use client'
import { useEffect, useRef, useState } from 'react'
import { checkPath, passcodePath, temporary } from '@/lib/guide'
import { leads } from '@/lib/pace'
import { kindName, type Device } from '@/lib/types'
import { Practice } from './practice'
import { Crumbs, DeviceScreen, Problem, Track } from './ui'
import type { useOp } from './use-op'

type Stage = 'sound' | 'practice' | 'prepare' | 'loading' | 'playing' | 'saving'
type Clock = { lead: number; second: number; length: number }

/**
 * The real passcode. One audio element is used throughout, because phones only allow sound from an
 * element the customer has already played. The recording is downloaded in full before it starts, so
 * a dropped connection cannot cut an instruction short.
 */
export function PasscodeSetup({ device, ops, onLive, practiced, check = false, onHeard }: { check?: boolean; onHeard?: () => void; device: Device; ops: ReturnType<typeof useOp>; onLive: (v: boolean) => void; practiced: boolean }) {
  const { op, busy, error, setError, router } = ops
  const name = kindName[device.kind]
  const audio = useRef<HTMLAudioElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const url = useRef('')
  // `check` plays the same passcode once more, to open the lock before a lockdown or a Strict commitment starts.
  const [stage, setStage] = useState<Stage>(check ? 'prepare' : 'sound')
  const [heard, setHeard] = useState(false)
  const [slow, setSlow] = useState(false)
  // In a lockdown they type the temporary passcode on the way, so it takes a little longer.
  const change = !check && device.rules === 3
  const [lead, setLead] = useState(change ? 60 : 30)
  const [clock, setClock] = useState<Clock>({ lead: 30, second: 0, length: 1 })
  const [at, setAt] = useState(0)
  const [paused, setPaused] = useState(false)
  const [passed, setPassed] = useState(practiced)
  const [tries, setTries] = useState(0)
  const [helper, setHelper] = useState(false)

  useEffect(() => { if (stage !== 'sound') { window.scrollTo({ top: 0, behavior: 'instant' }); title.current?.focus() } }, [stage])
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current) }, [])
  // A browser can stall without an error, for example in the background. Say so, instead of going quiet.
  const [stuck, setStuck] = useState(false)
  const done = useRef(() => {})
  const place = useRef(0)
  useEffect(() => {
    if (stage !== 'playing') return setStuck(false)
    let last = -1, still = 0, reloads = 0
    const t = setInterval(() => {
      const a = audio.current
      if (!a) return
      // A player that failed has no position at all, so “not moving” alone would miss it.
      const broken = a.error !== null || Number.isNaN(a.currentTime)
      still = broken || (!a.paused && a.currentTime === last) ? still + 1 : 0
      if (!broken) { last = a.currentTime; place.current = last }
      setStuck(still >= 4)
      if (broken) { if (reloads < 3) { reloads++; void again() } return }
      // WebKit can end or pause without sending the event, so look at the player itself as well.
      // Only the closing words are left in the last second and a half.
      if (a.ended || a.currentTime >= a.duration - 0.1 || (still >= 3 && a.currentTime >= a.duration - 1.5)) done.current()
      else setPaused(a.paused)
    }, 1000)
    return () => clearInterval(t)
  }, [stage])
  const live = stage === 'loading' || stage === 'playing' || stage === 'saving'
  useEffect(() => {
    if (!live) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [live])

  async function test() {
    const a = audio.current!
    a.src = '/sound-test.mp3'; setError('')
    try { await a.play(); setHeard(true) } catch { setError('Your browser did not play the sound. Check that this tab is not muted, then try again.') }
  }
  const play = async () => { try { await audio.current!.play(); setPaused(false) } catch { setPaused(true) } }
  /** Loads the recording again from memory and carries on from the same second. The code does not change. */
  async function again() {
    const a = audio.current
    if (!a || !url.current) return
    a.addEventListener('loadedmetadata', () => { a.currentTime = place.current }, { once: true })
    a.src = url.current
    await play()
  }
  function forget() {
    const a = audio.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = ''
  }
  async function begin() {
    setError(''); setStage('loading'); onLive(true)
    let issued = false
    try {
      const r = await fetch(`/api/devices/${device.id}/${check ? 'proof' : 'instructions'}?pace=${slow ? 'slow' : 'normal'}&lead=${lead}`, { method: 'POST', cache: 'no-store' })
      if (!r.ok) {
        const m = await r.json().catch(() => null)
        onLive(false); setStage('prepare')
        setError(m?.message ?? 'We could not prepare your passcode. Please try again.')
        if (r.status === 401) router.push('/login?next=' + encodeURIComponent(location.pathname))
        else router.refresh()
        return
      }
      issued = true
      const n = (h: string) => Number(r.headers.get(h))
      const c = { lead: n('x-lead'), second: n('x-second-at'), length: n('x-length') }
      url.current = URL.createObjectURL(await r.blob())
      setClock(c); setAt(0); place.current = 0; setStage('playing')
      audio.current!.src = url.current
      await play()
    } catch {
      // The request may have reached us even though the reply did not. The server knows.
      forget(); onLive(false); setStage('prepare')
      setError(issued ? 'The download was cut off before anything played.' : 'We could not reach the server. Check your connection and try again.')
      router.refresh()
    }
  }
  async function finish() {
    forget()
    if (check) return onHeard?.()
    setStage('saving')
    const r = await op('played')
    if (r && (r.ok || r.code === 'wrong_state')) { onLive(false); router.refresh() }
  }
  async function stop() {
    forget()
    if (check) return setStage('prepare')
    await op('interrupted')
    setStage('prepare'); onLive(false); router.refresh()
  }

  useEffect(() => { done.current = () => void finish() })
  const player = <audio ref={audio} preload="auto" onTimeUpdate={(e) => stage === 'playing' && setAt(e.currentTarget.currentTime)} onPause={() => stage === 'playing' && setPaused(true)} onPlay={() => setPaused(false)} onEnded={() => stage === 'playing' && finish()} />
  const h1 = (t: string) => <h1 tabIndex={-1} ref={title}>{t}</h1>
  const path = check ? checkPath(device.kind) : passcodePath(device)

  return (
    <div className="stack setup">
      {player}
      <div className="narrow"><Track at={check ? 3 : 2} /></div>
      {stage === 'sound' && <div className="narrow stack">
        {h1('Check your sound')}
        <p>A voice will tell you which keys to tap on your {name}. It hides the passcode among sums, letters and deleted digits, so it is hard to remember. You will hear the whole thing twice, because your {name} asks twice.</p>
        <p>Find somewhere quiet, and turn your volume up.</p>
        <div className="actions"><button className={heard ? 'btn alt' : 'btn'} onClick={test}>{heard ? 'Play it again' : 'Play test sound'}</button></div>
        {heard && <div className="stack tight">
          <p><b>Did you hear “your sound is ready”?</b></p>
          <div className="actions"><button className="btn" onClick={() => setStage('practice')}>Yes, clearly</button></div>
          <details><summary>No, or not clearly</summary><ul><li>Turn up the volume on this computer or phone, and check that the browser tab is not muted.</li><li>If you use headphones, check that sound is going to them.</li><li>On an iPhone, turn off Silent Mode.</li></ul></details>
        </div>}
        <Problem>{error}</Problem>
      </div>}

      {stage === 'practice' && <div className="narrow stack">
        {h1('Practice once first')}
        <p>{passed ? 'You’ve done this before, so practice is up to you.' : 'Get one practice right, then you’re ready.'} It uses a made-up code on the keypad below{device.kind === 'mac' ? '. You can type the numbers on your keyboard' : ''}. We show the words here. In the real one you only hear them.</p>
        <Examples letters={device.kind !== 'mac'} />
        <Practice kind={device.kind} recovery={device.recovery} onDone={passed ? () => setStage('prepare') : undefined} onOutcome={(good) => { if (good) { setPassed(true); void op('practiced', {}, false) } else setTries((n) => n + 1) }} />
        {passed ? <button className="link" style={{ justifySelf: 'start' }} onClick={() => setStage('prepare')}>Skip practice</button>
          : <details open={tries >= 2 || undefined}><summary>This is hard for me to do</summary><div className="stack tight"><p>Try the slower speed, and repeat it as often as you like. If hearing the voice or tapping in time is difficult, ask someone to do it with you. They hear and tap the code, so pick someone who won’t tell you.</p><label className="check"><input type="checkbox" checked={helper} onChange={(e) => setHelper(e.target.checked)} /><span>Someone is here to help me with the real one.</span></label><div><button className="btn alt" disabled={!helper} onClick={() => setStage('prepare')}>Continue with a helper</button></div></div></details>}
      </div>}

      {(stage === 'prepare' || stage === 'loading') && <div className={check ? '' : 'guide'}>
        <div className="stack">
          {h1(check ? 'Check the lock' : 'Get ready for the real one')}
          <p>When you press start, you have {lead} seconds to open this on your {name}:</p>
          <Crumbs path={path} />
          <p>{check ? 'Stop when it asks for the Screen Time passcode. The voice will say when to begin. Don’t change anything on that page.' : change ? `Choose Change Screen Time Passcode again, and enter ${temporary}. Stop at the empty keypad that asks for a new passcode. The voice will say when to begin.` : 'Stop when the empty keypad appears. The voice will say when to begin.'}</p>
          <fieldset><legend>Time to get there</legend><div className="segment">{leads.map((n) => <label key={n}><input type="radio" name="lead" checked={lead === n} onChange={() => setLead(n)} />{n} seconds</label>)}</div></fieldset>
          <fieldset><legend>Pace</legend><div className="segment">{[false, true].map((v) => <label key={String(v)}><input type="radio" name="pace" checked={slow === v} onChange={() => setSlow(v)} />{v ? 'Slower' : 'Normal'}</label>)}</div></fieldset>
          <ul>
            <li>Tap exactly what you hear, even when it sounds odd. Deleting digits is part of it.</li>
            <li>Some questions start with “Don’t tap this one”. Leave those.</li>
            <li>If you miss one, press “I made a mistake”. {check ? 'Cancel the keypad and try again. It is the same passcode.' : 'We will start again with a new code.'}</li>
            <li>Do not write anything down or record the sound. That would undo the point.</li>
          </ul>
          {device.kind !== 'mac' && <details><summary>This page is open on the same {name}</summary><div className="stack tight"><p><b>Use another screen if you possibly can.</b> When you switch to {path[0]}, your browser may pause the sound. We can’t promise that it keeps playing.</p><p>If you have only this {name}, keep the volume up and choose 60 seconds. If the voice stops, come back here and press Resume. If you lose your place, press “I made a mistake”. Your passcode is saved either way, so you can’t get locked out.</p></div></details>}
          <Problem>{error}</Problem>
          <div className="actions"><button className="btn" disabled={stage === 'loading'} onClick={begin}>{stage === 'loading' ? (check ? 'One moment…' : 'Preparing your passcode…') : `Start the ${lead} second countdown`}</button>{!check && <button className="link" disabled={stage === 'loading'} onClick={() => setStage('practice')}>Practice more</button>}</div>
        </div>
        {!check && <DeviceScreen kind={device.kind} screen={{ title: path.at(-2)!, back: path.at(-3), rows: [{ label: path.at(-1)!, tap: true, link: true }] }} />}
      </div>}

      {stage === 'playing' && <div className="narrow stack" style={{ textAlign: 'center' }}>
        {at < clock.lead ? <>
          {h1(check ? `Open this page on your ${name}` : `Open the passcode screen on your ${name}`)}
          <div className="clock nums" role="timer"><b>{Math.max(1, Math.ceil(clock.lead - at))}</b><span className="soft">seconds until the first instruction</span></div>
          <div style={{ justifySelf: 'center' }}><Crumbs path={path} /></div>
          {change && <p>Enter {temporary}, then stop at the empty keypad.</p>}
        </> : <>
          {h1(at < clock.second ? 'Listen and tap' : 'Now the second time')}
          <p>{at < clock.second ? `Look at your ${name}, not at this screen.` : `Your ${name} asks for the same passcode again. The instructions are different.`}</p>
          <div className="bar" role="progressbar" aria-label="Instructions played" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((at - clock.lead) / (clock.length - clock.lead)) * 100)}><i style={{ width: `${((at - clock.lead) / (clock.length - clock.lead)) * 100}%` }} /></div>
        </>}
        {paused && <p className="note warn" role="status">Paused. Your {name} will wait for you.</p>}
        {stuck && !paused && <p className="note warn" role="alert"><b>The sound has stopped.</b> Your passcode is saved. Try the sound again. If you’ve lost your place, press “I made a mistake” and we’ll start over.</p>}
        <div className="actions" style={{ justifyContent: 'center' }}>
          {stuck && !paused ? <button className="btn alt" onClick={again}>Try the sound again</button>
            : <button className="btn alt" onClick={() => (paused ? play() : audio.current!.pause())}>{paused ? 'Resume' : 'Pause'}</button>}
          <button className="link" disabled={busy} onClick={stop}>I made a mistake</button>
        </div>
      </div>}

      {stage === 'saving' && <div className="narrow stack">
        {h1(error ? 'Your passcode is safe' : 'Saving…')}
        {error && <><Problem>{error}</Problem><p>The instructions finished, and we have your passcode. We only need to record that you are done.</p><div className="actions"><button className="btn" disabled={busy} onClick={finish}>Try again</button></div></>}
      </div>}
    </div>
  )
}

/** What the voice sounds like in words, before it matters. */
const Examples = ({ letters }: { letters: boolean }) => (
  <table className="cues"><thead><tr><th scope="col">You hear</th><th scope="col">You tap</th></tr></thead><tbody>
    <tr><td>“Tap four.”</td><td>4</td></tr>
    <tr><td>“What is two plus three? Tap the answer.”</td><td>5</td></tr>
    {letters && <tr><td>“Tap the key with B, as in boat.”</td><td>2, the ABC key</td></tr>}
    <tr><td>“Don’t tap this one. What is six plus two?”</td><td>Nothing</td></tr>
    <tr><td>“Tap delete, once.”</td><td>The delete key</td></tr>
  </tbody></table>
)
