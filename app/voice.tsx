import { useEffect, useRef, useState } from 'react'
import { AudioLines, Check, Delete, Headphones, Volume2 } from 'lucide-react'
import clips from './clips.json'
import { manage, type Device } from './client'

const keypad = ['', '', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ']
const math = ['2 − 2', '3 − 2', '1 + 1', '1 + 2', '2 + 2', '2 + 3', '4 + 2', '3 + 4', '4 + 4', '5 + 4']
const number = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n
const descriptions = (cue: string) => {
  const d = +cue.slice(-1)
  if (cue === 'erase') return 'Tap backspace once'
  if (cue[0] === 'l') return 'Tap the key with the letter ' + keypad[d][0]
  if (cue[0] === 'm') return 'What is ' + math[d] + '?'
  return 'Tap number ' + d
}
function practiceSet() {
  const digits = Array.from({ length: 4 }, () => number(10))
  const passes = [0, 1].map((pass) => {
    const skip = number(3)
    return digits.flatMap((d, i) => [
      ...(i < 3 && i !== skip ? ['l' + (number(8) + 2), 'erase'] : []),
      ((i + pass) % 2 === 0 ? 'm' : d >= 2 && number(2) ? 'l' : 'd') + d,
    ])
  })
  return { passes, code: digits.join('') }
}
const clip = (key: string) => (clips as Record<string, number[]>)[key]
type Props = {
  item: Device | null
  demo: boolean
  create: () => Promise<Device>
  complete: (sample: string) => void
  back: () => void
  recover: () => void
}
export function Voice({ item, demo, create, complete, back, recover }: Props) {
  const [stage, show] = useState<'test' | 'practice' | 'ready' | 'playing' | 'end'>('test')
  const [sample, set] = useState<ReturnType<typeof practiceSet> | null>(null)
  const [pos, next] = useState(0),
    [dots, fill] = useState(0),
    [heard, confirm] = useState(false)
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [pace, speed] = useState(3.6)
  const [preview, previewing] = useState(false)
  const [seconds, count] = useState(30),
    [part, say] = useState(0)
  const ctx = useRef<AudioContext | null>(null),
    buffer = useRef<AudioBuffer | null>(null),
    track = useRef<AudioBufferSourceNode | null>(null)
  const timer = useRef<number>(0),
    alive = useRef(true),
    generation = useRef(0)
  function cancel() {
    generation.current++
    window.clearInterval(timer.current)
    if (track.current) {
      track.current.onended = null
      track.current.stop()
      track.current.disconnect()
      track.current = null
    }
  }
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      cancel()
      void ctx.current?.close()
    }
  }, [])
  async function init() {
    if (!ctx.current) ctx.current = new AudioContext()
    const audio = ctx.current
    await audio.resume()
    if (!buffer.current) {
      const r = await fetch('/prompts.mp3')
      if (!r.ok) throw Error('Audio did not load. Reconnect and try again.')
      buffer.current = await audio.decodeAudioData(await r.arrayBuffer())
    }
    return audio
  }
  function schedule(audio: AudioContext, key: string, at: number) {
    const source = audio.createBufferSource()
    source.buffer = buffer.current
    source.connect(audio.destination)
    const [offset, length] = clip(key)
    source.start(at, offset, length)
    return source
  }
  async function sound(key: string) {
    cancel()
    const version = generation.current
    wait(true)
    fail('')
    try {
      const audio = await init()
      if (!alive.current || version !== generation.current) return
      const node = schedule(audio, key, audio.currentTime + 0.05)
      track.current = node
      node.onended = () => {
        if (key === 'test') confirm(true)
        wait(false)
      }
    } catch {
      wait(false)
      fail('Could not play audio. Check the connection, unmute this tab and try again.')
    }
  }
  function begin() {
    cancel()
    const exercise = practiceSet()
    set(exercise)
    void sound(exercise.passes[0][0])
    next(0)
    fill(0)
    show('practice')
    fail('')
    window.scrollTo(0, 0)
  }
  const actions = sample?.passes.flat() || []
  const cue = actions[pos]
  function tap(key: string) {
    if (!cue || !sample) return
    if ((cue === 'erase' ? 'erase' : cue[1]) !== key) {
      fail(
        cue === 'erase'
          ? 'Use the backspace key at bottom right.'
          : cue[0] === 'l'
            ? 'Look below the numbers for the letter.'
            : 'Check the prompt and try again.',
      )
      return
    }
    cancel()
    wait(false)
    fail('')
    const total = pos + 1
    next(total)
    fill(total === 8 ? 0 : dots + (key === 'erase' ? -1 : 1))
    if (total === actions.length) {
      if (demo) complete(sample.code)
      else {
        show('ready')
        window.scrollTo(0, 0)
      }
    } else void sound(actions[total])
  }
  async function play(trial = false) {
    previewing(trial)
    count(30)
    say(0)
    wait(true)
    fail('')
    cancel()
    const version = generation.current
    let issued = false
    try {
      const audio = await init()
      if (!alive.current || version !== generation.current) return
      let passes: string[][]
      if (trial) passes = practiceSet().passes
      else {
        const record = item || (await create())
        if (!alive.current || version !== generation.current) return
        issued = true
        passes = (await manage('issue', record.id)).passes
      }
      if (!alive.current || version !== generation.current) return
      if (passes.length !== 2 || passes.some((pass) => pass.length !== 8 || pass.some((c) => !clip(c))))
        throw Error('Invalid response.')
      const first = audio.currentTime + 30
      const second = first + pace * 8 + 4
      const finish = second + pace * 8 + 3
      schedule(audio, 'start', first)
      schedule(audio, 'again', second)
      passes.forEach((pass, i) =>
        pass.forEach((key, j) => schedule(audio, key, (i ? second : first) + 2.8 + j * pace)),
      )
      const last = schedule(audio, 'done', finish)
      last.onended = () => {
        if (alive.current && generation.current === version) {
          clearInterval(timer.current)
          if (trial) show('test')
          else {
            show('end')
            void audio.close()
          }
        }
      }
      timer.current = window.setInterval(() => {
        count(Math.max(0, Math.ceil(first - audio.currentTime)))
        say(audio.currentTime >= second ? 2 : audio.currentTime >= first ? 1 : 0)
      }, 200)
      show('playing')
    } catch (e) {
      if (!alive.current) return
      if (issued) {
        void ctx.current?.close()
        recover()
      } else fail(e instanceof Error ? e.message : 'Audio unavailable. Check your sound and try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <>
      {stage === 'test' && (
        <>
          <div className="eyebrow">
            <Headphones size={18} /> Voice setup
          </div>
          <h2>Check your sound</h2>
          <p>
            Use headphones at a comfortable volume. Keep this tab open on a second screen while you work
            in Settings. Switching apps can pause audio.
          </p>
          <div className="well">
            <b>Listen for “One, two, three”</b>
            <button className="secondary" disabled={busy} onClick={() => sound('test')}>
              <Volume2 size={19} />
              {busy ? 'Playing…' : 'Test sound'}
            </button>
          </div>
          <h3>Follow the prompt</h3>
          <div className="legend">
            {[
              ['Tap number 6', '6'],
              ['Key with the letter A', '2 · ABC'],
              ['What is 2 + 3?', '5'],
              ['Backspace once', 'Erase last tap'],
            ].map(([l, r]) => (
              <div key={l}>
                {l}
                <b>{r}</b>
              </div>
            ))}
          </div>
          <button className="primary full" disabled={!heard || busy} onClick={begin}>
            I heard it · Practice
          </button>
          {demo && (
            <button className="secondary full" disabled={!heard || busy} onClick={() => play(true)}>
              Hear a timed sample
            </button>
          )}
          <button className="link" onClick={back}>
            Back
          </button>
        </>
      )}
      {stage === 'practice' && sample && (
        <>
          <div className="eyebrow">
            <AudioLines size={17} /> Practice · {pos + 1} of {actions.length}
          </div>
          <h2>{pos < 8 ? 'Try the keypad' : 'Confirm the sample'}</h2>
          <p>
            Stay here. Tap the keys below. After four dots, a different set of clues will confirm the
            same code.
          </p>
          <div className="practicecue" aria-live="polite">
            {descriptions(cue)}
            <button aria-label="Hear practice clue" onClick={() => sound(cue)}>
              <Volume2 />
            </button>
          </div>
          <div className="dots" aria-label={dots + ' of 4 digits'}>
            {[0, 1, 2, 3].map((i) => (
              <i key={i} className={dots > i ? 'lit' : ''} />
            ))}
          </div>
          <div className="keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0, 10].map((i) =>
              i === -1 ? (
                <span key={i} />
              ) : (
                <button
                  key={i}
                  aria-label={i === 10 ? 'Backspace' : String(i)}
                  onClick={() => tap(i === 10 ? 'erase' : String(i))}
                >
                  {i === 10 ? (
                    <Delete />
                  ) : (
                    <>
                      {i}
                      <small>{keypad[i]}</small>
                    </>
                  )}
                </button>
              ),
            )}
          </div>
          <button className="link" onClick={begin}>
            Try a new sample
          </button>
        </>
      )}
      {stage === 'ready' && (
        <>
          <div className="eyebrow">
            <Check size={17} /> Practice complete
          </div>
          <h2>Ready for Settings?</h2>
          <p>
            Use a fresh Screen Time code. Do not enter these prompts on the device unlock screen or save
            the digits.
          </p>
          <div className="well">
            <b>Settings → Screen Time → Passcode & Management → Lock Screen Time Settings</b>Older
            devices show Lock Screen Time Settings or Use Screen Time Passcode directly. Stop if you see
            Change Screen Time Passcode.
          </div>
          <p>
            After you press play you have 30 seconds to open the empty keypad. Listen for both entries.
            Keep this tab in front. The real prompts play only once.
          </p>
          <div className="pair">
            {[3.6, 5].map((s) => (
              <button key={s} aria-pressed={s === pace} disabled={busy} onClick={() => speed(s)}>
                {s === 5 ? 'Slower' : 'Normal'}
              </button>
            ))}
          </div>
          <button className="primary full" disabled={busy} onClick={() => play()}>
            <AudioLines />
            {busy ? 'Preparing…' : 'Play one-time instructions'}
          </button>
          <button className="link" disabled={busy} onClick={begin}>
            Practice again
          </button>
        </>
      )}
      {stage === 'playing' && (
        <div className="center">
          <div className="orb">{part ? <AudioLines size={46} /> : seconds}</div>
          {preview ? (
            <>
              <h2>Timed voice demo</h2>
              <p>
                Listen only. Leave Settings closed. After the countdown you’ll hear two sets of clues for
                a sample code.
              </p>
              <button
                className="secondary full"
                onClick={() => {
                  void ctx.current?.close()
                  ctx.current = null
                  cancel()
                  show('test')
                }}
              >
                End sample
              </button>
            </>
          ) : (
            <>
              <h2>
                {part === 0 ? 'Open the keypad' : part === 1 ? 'Enter the code' : 'Confirm the code'}
              </h2>
              <p>
                {part === 0
                  ? 'Settings → Screen Time → Passcode & Management → Lock Screen Time Settings. Wait for the voice.'
                  : 'Follow each instruction on the device. If the prompts stop or you lose your place, stop here. Don’t guess.'}
              </p>
              <button
                className="secondary full"
                onClick={() => {
                  void ctx.current?.close()
                  recover()
                }}
              >
                Stop and check setup
              </button>
            </>
          )}
        </div>
      )}
      {stage === 'end' && (
        <>
          <h2>Check your device</h2>
          <p>
            Complete recovery with your own Apple Account in Settings. Look for Change Screen Time
            Passcode to confirm both entries worked.
          </p>
          <button className="primary full" onClick={() => complete('')}>
            Both entries worked
          </button>
          <button className="link" onClick={recover}>
            I missed a prompt or I’m unsure
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
