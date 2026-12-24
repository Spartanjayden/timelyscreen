'use client'
import { useEffect, useState } from 'react'
import { Practice, type Round } from './practice'

const right = (guess: string, code: string) => guess.split('').filter((d, i) => d === code[i]).length
/** Made-up codes only. Nothing is sent: the person reads or copies the result to whoever asked them. */
export function VoiceTest() {
  const [rounds, setRounds] = useState<Round[]>([])
  const [guess, setGuess] = useState('')
  const [first, setFirst] = useState('')
  const [second, setSecond] = useState('')
  const [until, setUntil] = useState(0)
  const [now, setNow] = useState(0)
  const [said, setSaid] = useState('')
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const last = rounds.at(-1), good = last?.missed === 0
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  const ask = (title: string, done: (g: string) => void) => <form className="stack tight" onSubmit={(e) => { e.preventDefault(); if (guess.length === 4) { done(guess); setGuess('') } }}>
    <h1>{title}</h1><p>Guess if you have to. Use 0 where you have no idea.</p>
    <label className="field">The code<input value={guess} onChange={(e) => setGuess(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" /></label>
    <div><button className="btn" disabled={guess.length < 4}>Continue</button></div>
  </form>
  if (first && second && last) {
    const result = `Finished on try ${rounds.length}. Speed: ${last.slow ? 'slower' : 'normal'}. Wrong entries before that: ${rounds.slice(0, -1).reduce((n, r) => n + r.missed, 0)}. Digits right straight after: ${right(first, last.code)} of 4. After 10 minutes: ${right(second, last.code)} of 4.`
    return <><h1>Thank you. That’s it.</h1><p className="note" data-testid="result">{result}</p><p>Please send this to the person who asked you. It says nothing about you, and this page hasn’t sent it anywhere.</p>
      <div className="actions"><button className="btn" onClick={() => navigator.clipboard.writeText(result).then(() => setSaid('Copied.'), () => setSaid('Copying was not allowed. Select the text instead.'))}>Copy the result</button><span role="status">{said}</span></div></>
  }
  if (first) return left ? <><h1>Now do something else</h1><p>Keep this page open, and don’t write the code down. We’ll ask you again in <b className="nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b>.</p></> : ask('What was the code?', setSecond)
  if (good) return ask('Straight away: what was the code?', (g) => { setFirst(g); setNow(Date.now()); setUntil(Date.now() + 600_000) })
  return <><h1>Help us test the voice</h1><p>You’ll enter a made-up code by ear, three times. Then we ask what it was, now and in 10 minutes. It takes about 13 minutes. Please don’t write anything down.</p><p className="soft">If you go off track, that’s useful too. Try again.</p>
    <Practice recovery="skip" onOutcome={(_, r) => setRounds((l) => [...l, r])} /></>
}
