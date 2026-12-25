'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Delete } from 'lucide-react'
import index from '@/voice/clips.json'
import { paces } from '@/lib/pace'
import { describe, letters, sample } from '@/lib/practice'
import type { Kind, Recovery } from '@/lib/types'

const clips = index.clips as unknown as Record<string, [number, number]>
type Outcome = 'good' | 'missed'
type Part = 1 | 2 | 3
/** `code` is the made-up one. It is handed on only for the memory test page. */
export type Round = { code: string; slow: boolean; missed: number }
type Props = { kind?: Kind; recovery?: Recovery | null; quiz?: boolean; /** One entry instead of two, for the homepage. */ quick?: boolean; onDone?: () => void; onOutcome?: (good: boolean, round: Round) => void }
const next: Partial<Record<Recovery, string>> = {
  own: 'At this point your device asks for an Apple Account. In the real setup, you sign in with your own.',
  partner: 'At this point your device asks for an Apple Account. In the real setup, hand it to the person you trust and look away.',
  skip: 'At this point your device asks for an Apple Account. In the real setup, tap Cancel, then Skip.',
  second: 'At this point your device asks for an Apple Account. In the real setup, you add your second account.',
}

/** A made-up code, on a keypad in the page. Nothing here is sent anywhere, or can touch a device. */
export function Practice({ kind = 'iphone', recovery, quiz = false, quick = false, onDone, onOutcome }: Props) {
  const [slow, setSlow] = useState(false)
  const [text, setText] = useState('')
  const [count, setCount] = useState(0)
  const [part, setPart] = useState<'idle' | 'loading' | 'between' | Part | 'over'>('idle')
  const [entry, setEntry] = useState('')
  const [outcome, setOutcome] = useState<Outcome>('good')
  const [problem, setProblem] = useState('')
  const [guess, setGuess] = useState('')
  const [told, setTold] = useState('')
  const now = useRef('')
  const code = useRef('')
  const run = useRef(0)
  const ctx = useRef<AudioContext | null>(null)
  const live = typeof part === 'number', check = recovery === 'skip' || recovery === 'second'
  useEffect(() => () => { run.current++; void ctx.current?.close() }, [])

  const tap = useCallback((k: string) => {
    now.current = k === 'x' ? now.current.slice(0, -1) : now.current.length < 4 ? now.current + k : now.current
    setEntry(now.current)
  }, [])
  useEffect(() => {
    if (!live) return
    const key = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) tap(e.key); else if (e.key === 'Backspace') { e.preventDefault(); tap('x') } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [live, tap])

  async function start() {
    const id = ++run.current
    const mine = () => run.current === id
    setProblem(''); setGuess(''); setTold(''); setPart('loading')
    try {
      const audio = (ctx.current ??= new AudioContext())
      // Some in-app browsers never let sound start. The homepage has the words on screen, so it carries on without.
      await (quick ? Promise.race([audio.resume(), new Promise((r) => setTimeout(r, 1500))]) : audio.resume())
      const file = await fetch('/voice.mp3')
      if (!file.ok) throw new Error()
      const sound = await audio.decodeAudioData(await file.arrayBuffer())
      if (!mine()) return
      const play = (key: string) => {
        if (audio.state !== 'running') return clips[key][1] / index.rate
        const src = audio.createBufferSource()
        src.buffer = sound; src.connect(audio.destination)
        src.start(0, clips[key][0] / index.rate, clips[key][1] / index.rate)
        return clips[key][1] / index.rate
      }
      const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000))
      const s = sample(kind !== 'mac', check)
      if (quick) s.passes.length = 1
      code.current = s.code
      let missed = 0
      for (const p of s.passes.keys()) {
        if (p === 2) { setText(next[recovery!]!); setCount((n) => n + 1); const said = play(recovery === 'skip' ? 'skip' : 'done'); setPart('between'); await wait(said + 0.5); if (!mine()) return }
        setPart((p + 1) as Part)
        setText(['Listen, then tap.', 'Now enter it a second time, with new instructions.', 'Once more, to check the lock.'][p])
        const intro = play(['first', 'second', 'proof'][p])
        // Leave the finished entry on screen for a moment, as the device does.
        await wait(0.7); if (!mine()) return
        now.current = ''; setEntry('')
        await wait(intro - 0.1); if (!mine()) return
        for (const cue of s.passes[p]) {
          setText(describe(cue)); setCount((n) => n + 1); play(cue)
          await wait(paces[slow ? 'slow' : 'normal']); if (!mine()) return
        }
        if (now.current !== s.code) missed++
      }
      const good = missed === 0
      play(check ? 'proofdone' : recovery && next[recovery] ? recovery : 'done'); setOutcome(good ? 'good' : 'missed'); setPart('over'); onOutcome?.(good, { code: s.code, slow, missed })
    } catch {
      if (mine()) { setPart('idle'); setProblem('The sound didn’t load. Check your connection and try again.') }
    }
  }
  function stop() { run.current++; void ctx.current?.close(); ctx.current = null; now.current = ''; setEntry(''); setPart('idle') }

  const pace = <fieldset><legend className="sr">Speed</legend><div className="segment" style={{ justifyContent: 'center' }}>{[false, true].map((v) => <label key={String(v)}><input type="radio" name="practice-pace" checked={slow === v} onChange={() => setSlow(v)} />{v ? 'Slower' : 'Normal speed'}</label>)}</div></fieldset>
  const label = <p className="tag">Practice passcode. Not connected to any device.</p>

  if (part === 'over') return (
    <div className="practice">
      {label}
      <div className="stack tight" role="status">
        <h2>{outcome === 'good' ? check ? 'You got it every time.' : quick ? 'You got it.' : 'You got it both times.' : 'That didn’t match.'}</h2>
        {!check && recovery && next[recovery] && <p>{next[recovery]}</p>}
        <p>{outcome === 'good' ? quick ? 'In the real setup, you enter it again from different instructions.' : `You entered the same passcode ${check ? 'three times' : 'twice'} from different instructions. The real setup works the same way.` : quick ? 'If this happens in setup, you start again with a new passcode. You can also slow the voice down.' : 'Follow each instruction as you hear it, and don’t go back to fix earlier ones. The slower speed can help.'}</p>
      </div>
      {quiz && (!quick || outcome === 'good') && (told ? <div className="stack tight" role="status">
        <p><b>{told === code.current ? 'You remembered it.' : 'That’s not it.'} The passcode was <span className="nums">{code.current}</span>.</b></p>
        <p>{told === code.current ? 'That can happen. The voice makes it hard to remember, not impossible.' : 'In the real setup, we store it and you don’t see it until your date.'}</p>
      </div> : <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (guess.length === 4) setTold(guess) }}>
        <label className="field">What was the passcode?<input value={guess} onChange={(e) => setGuess(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" placeholder="Four digits" /></label>
        <div className="actions"><button className="btn alt" disabled={guess.length < 4}>Check</button><button type="button" className="link" onClick={() => setTold('?')}>I don’t remember</button></div>
      </form>)}
      <div className="actions">
        {onDone && <button className="btn" onClick={onDone}>Continue</button>}
        {quick && (told || outcome === 'missed') && <a className="btn" href="/start">Get started</a>}
        <button className={onDone || quiz ? 'btn alt' : 'btn'} onClick={start}>{quick ? 'Try again' : 'Practice again'}</button>
      </div>
      {!onDone && !quick && pace}
    </div>
  )
  return (
    <div className="practice">
      {label}
      {live || part === 'between' ? <>
        <p className="small" style={{ textAlign: 'center' }}>{part === 'between' ? 'Between entries' : ['First entry', 'Second entry', 'Checking the lock'][(part as Part) - 1]}</p>
        <p className="cue" data-n={count}>{text}</p>
      </> : <>{!quick && pace}<button className="btn" style={{ justifySelf: 'center' }} disabled={part === 'loading'} onClick={start}>{part === 'loading' ? 'Loading sound…' : quick ? 'Start the demo' : 'Start practice'}</button></>}
      {problem && <p className="note bad" role="alert">{problem}</p>}
      {(!quick || live || part === 'between') && <><div className="dots" aria-label={`${entry.length} of 4 digits entered`} role="img">{[0, 1, 2, 3].map((i) => <i key={i} className={i < entry.length ? 'on' : ''} />)}</div>
      <div className="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'].map((k, i) => k === '' ? <span key="gap" /> : (
          <button key={k} type="button" disabled={!live} aria-label={k === 'x' ? 'Delete' : undefined} onClick={() => tap(k)}>{k === 'x' ? <Delete size={26} /> : k}{k !== 'x' && kind !== 'mac' && <small>{letters[+k]}</small>}</button>
        ))}
      </div></>}
      {live && <button className="link" style={{ justifySelf: 'center' }} onClick={stop}>Stop practice</button>}
    </div>
  )
}
