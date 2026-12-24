'use client'
import { useEffect, useRef, useState } from 'react'
import { passcodePath } from '@/lib/guide'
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
export function PasscodeSetup({ device, ops, onLive }: { device: Device; ops: ReturnType<typeof useOp>; onLive: (v: boolean) => void }) {
  const { op, busy, error, setError, router } = ops
  const name = kindName[device.kind]
  const audio = useRef<HTMLAudioElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const url = useRef('')
  const [stage, setStage] = useState<Stage>('sound')
  const [heard, setHeard] = useState(false)
  const [slow, setSlow] = useState(false)
  const [lead, setLead] = useState(30)
  const [clock, setClock] = useState<Clock>({ lead: 30, second: 0, length: 1 })
  const [at, setAt] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => { if (stage !== 'sound') { window.scrollTo({ top: 0 }); title.current?.focus() } }, [stage])
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current) }, [])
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
      const r = await fetch(`/api/devices/${device.id}/instructions?pace=${slow ? 'slow' : 'normal'}&lead=${lead}`, { method: 'POST', cache: 'no-store' })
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
      setClock(c); setAt(0); setStage('playing')
      audio.current!.src = url.current
      await play()
    } catch {
      // The request may have reached us even though the reply did not. The server knows.
      forget(); onLive(false); setStage('prepare')
      setError(issued ? 'The download was cut off before anything played.' : 'We could not reach TimelyScreen. Check your connection and try again.')
      router.refresh()
    }
  }
  async function finish() {
    forget(); setStage('saving')
    const r = await op('played')
    if (r && (r.ok || r.code === 'wrong_state')) { onLive(false); router.refresh() }
  }
  async function stop() {
    forget()
    await op('interrupted')
    setStage('prepare'); onLive(false); router.refresh()
  }

  const player = <audio ref={audio} preload="auto" onTimeUpdate={(e) => stage === 'playing' && setAt(e.currentTarget.currentTime)} onPause={() => stage === 'playing' && setPaused(true)} onPlay={() => setPaused(false)} onEnded={() => stage === 'playing' && finish()} />
  const h1 = (t: string) => <h1 tabIndex={-1} ref={title}>{t}</h1>
  const path = passcodePath(device)

  return (
    <div className="stack setup">
      {player}
      <div className="narrow"><Track at={2} /></div>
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
        <p>This uses a made-up code on the keypad below. {device.kind === 'mac' ? 'You can type the numbers on your keyboard.' : `It looks like the one on your ${name}.`} In practice we show the words too. In the real one you will only hear them.</p>
        <label className="check"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} /><span>Speak more slowly</span></label>
        <Practice key={String(slow)} kind={device.kind} slow={slow} onDone={() => setStage('prepare')} />
        <button className="link" style={{ justifySelf: 'start' }} onClick={() => setStage('prepare')}>Skip practice</button>
      </div>}

      {(stage === 'prepare' || stage === 'loading') && <div className="guide">
        <div className="stack">
          {h1('Get ready for the real one')}
          <p>When you press start, you have {lead} seconds to open this on your {name}:</p>
          <Crumbs path={path} />
          <p>Stop when the empty keypad appears. The voice will say when to begin.</p>
          <fieldset><legend>Time to get there</legend><div className="segment">{leads.map((n) => <label key={n}><input type="radio" name="lead" checked={lead === n} onChange={() => setLead(n)} />{n} seconds</label>)}</div></fieldset>
          <fieldset><legend>Pace</legend><div className="segment">{[false, true].map((v) => <label key={String(v)}><input type="radio" name="pace" checked={slow === v} onChange={() => setSlow(v)} />{v ? 'Slower' : 'Normal'}</label>)}</div></fieldset>
          <ul>
            <li>Tap exactly what you hear, even when it sounds odd. Deleting digits is part of it.</li>
            <li>If you miss one, press “I made a mistake”. We will start again with a new code.</li>
            <li>Do not write anything down or record the sound. That would undo the point.</li>
          </ul>
          <details><summary>Are you using this page on the same {name}?</summary><p>That works too. Press start, switch to {path[0]}, and the sound keeps playing. Come back here when it ends. A second device is easier if you have one.</p></details>
          <Problem>{error}</Problem>
          <div className="actions"><button className="btn" disabled={stage === 'loading'} onClick={begin}>{stage === 'loading' ? 'Preparing your passcode…' : `Start the ${lead} second countdown`}</button><button className="link" disabled={stage === 'loading'} onClick={() => setStage('practice')}>Practice more</button></div>
        </div>
        <DeviceScreen kind={device.kind} screen={{ title: path.at(-2)!, back: path.at(-3), rows: [{ label: path.at(-1)!, tap: true, link: true }] }} />
      </div>}

      {stage === 'playing' && <div className="narrow stack" style={{ textAlign: 'center' }}>
        {at < clock.lead ? <>
          {h1(`Open the passcode screen on your ${name}`)}
          <div className="clock nums" role="timer"><b>{Math.max(1, Math.ceil(clock.lead - at))}</b><span className="soft">seconds until the first instruction</span></div>
          <div style={{ justifySelf: 'center' }}><Crumbs path={path} /></div>
        </> : <>
          {h1(at < clock.second ? 'Listen and tap' : 'Now the second time')}
          <p>{at < clock.second ? `Look at your ${name}, not at this screen.` : `Your ${name} asks for the same passcode again. The instructions are different.`}</p>
          <div className="bar" role="progressbar" aria-label="Instructions played" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((at - clock.lead) / (clock.length - clock.lead)) * 100)}><i style={{ width: `${((at - clock.lead) / (clock.length - clock.lead)) * 100}%` }} /></div>
        </>}
        {paused && <p className="note warn" role="status">Paused. Your {name} will wait for you.</p>}
        <div className="actions" style={{ justifyContent: 'center' }}>
          <button className="btn alt" onClick={() => (paused ? play() : audio.current!.pause())}>{paused ? 'Resume' : 'Pause'}</button>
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
