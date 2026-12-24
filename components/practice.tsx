'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Delete } from 'lucide-react'
import index from '@/voice/clips.json'
import { paces } from '@/lib/pace'
import { describe, letters, sample } from '@/lib/practice'
import type { Kind } from '@/lib/types'

const clips = index.clips as unknown as Record<string, [number, number]>
type Outcome = 'good' | 'missed'

/** A made-up code, on a keypad in the page. Nothing here is sent anywhere. */
export function Practice({ kind = 'iphone', slow = false, onDone }: { kind?: Kind; slow?: boolean; onDone?: () => void }) {
  const [text, setText] = useState('')
  const [count, setCount] = useState(0)
  const [part, setPart] = useState<'idle' | 'loading' | 1 | 2 | 'over'>('idle')
  const [entry, setEntry] = useState('')
  const [outcome, setOutcome] = useState<Outcome>('good')
  const [problem, setProblem] = useState('')
  const now = useRef('')
  const run = useRef(0)
  const ctx = useRef<AudioContext | null>(null)
  const live = part === 1 || part === 2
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
    setProblem(''); setPart('loading')
    try {
      const audio = (ctx.current ??= new AudioContext())
      await audio.resume()
      const file = await fetch('/voice.mp3')
      if (!file.ok) throw new Error()
      const sound = await audio.decodeAudioData(await file.arrayBuffer())
      if (!mine()) return
      const play = (key: string) => {
        const src = audio.createBufferSource()
        src.buffer = sound; src.connect(audio.destination)
        src.start(0, clips[key][0] / index.rate, clips[key][1] / index.rate)
        return clips[key][1] / index.rate
      }
      const wait = (s: number) => new Promise((r) => setTimeout(r, s * 1000))
      const s = sample(kind !== 'mac')
      let good = true
      for (const p of [0, 1]) {
        setPart((p + 1) as 1 | 2)
        setText(p ? 'Now enter it a second time, with new instructions.' : 'Listen, then tap.')
        const intro = play(p ? 'second' : 'first')
        // Leave the finished entry on screen for a moment, as the device does.
        await wait(0.7); if (!mine()) return
        now.current = ''; setEntry('')
        await wait(intro - 0.1); if (!mine()) return
        for (const cue of s.passes[p]) {
          setText(describe(cue)); setCount((n) => n + 1); play(cue)
          await wait(paces[slow ? 'slow' : 'normal']); if (!mine()) return
        }
        if (now.current !== s.code) good = false
      }
      play('done'); setOutcome(good ? 'good' : 'missed'); setPart('over')
    } catch {
      if (mine()) { setPart('idle'); setProblem('The practice sound did not load. Check your connection and try again.') }
    }
  }
  function stop() { run.current++; void ctx.current?.close(); ctx.current = null; now.current = ''; setEntry(''); setPart('idle') }

  if (part === 'over') return (
    <div className="stack" role="status">
      <div className="stack tight">
        <h2>{outcome === 'good' ? 'You got it both times.' : 'That one went off track.'}</h2>
        <p>{outcome === 'good' ? 'You entered the same four digits twice, from two different sets of instructions. The real one works the same way.' : 'That is what practice is for. Follow each instruction as you hear it, and do not try to correct earlier ones. A slower pace can help.'}</p>
      </div>
      <div className="actions">
        {onDone && <button className="btn" onClick={onDone}>Continue</button>}
        <button className={onDone ? 'btn alt' : 'btn'} onClick={start}>Practice again</button>
      </div>
    </div>
  )
  return (
    <div className="stack">
      {live ? <>
        <p className="soft small" style={{ textAlign: 'center' }}>{part === 1 ? 'First entry' : 'Second entry'}</p>
        <p className="cue" data-n={count}>{text}</p>
      </> : <button className="btn" style={{ justifySelf: 'center' }} disabled={part === 'loading'} onClick={start}>{part === 'loading' ? 'Loading sound…' : 'Start practice'}</button>}
      {problem && <p className="note bad" role="alert">{problem}</p>}
      <div className="dots" aria-label={`${entry.length} of 4 digits entered`} role="img">{[0, 1, 2, 3].map((i) => <i key={i} className={i < entry.length ? 'on' : ''} />)}</div>
      <div className="pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'x'].map((k, i) => k === '' ? <span key={i} /> : (
          <button key={k} type="button" disabled={!live} aria-label={k === 'x' ? 'Delete' : undefined} onClick={() => tap(k)}>{k === 'x' ? <Delete size={24} /> : k}{k !== 'x' && kind !== 'mac' && <small>{letters[+k]}</small>}</button>
        ))}
      </div>
      {live && <button className="link" style={{ justifySelf: 'center' }} onClick={stop}>Stop practice</button>}
    </div>
  )
}
