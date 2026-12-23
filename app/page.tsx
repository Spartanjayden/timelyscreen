'use client'
import { useEffect, useState, useRef } from 'react'
import {
  Check,
  ChevronDown,
  CircleHelp,
  LockKeyhole,
  Menu,
  MonitorSmartphone,
  Play,
  Settings2,
  ShieldCheck,
  Smartphone,
  Tablet,
  Timer,
  Volume2,
  X,
  CalendarDays,
} from 'lucide-react'
import { db, manage, type Device } from './client'

import { Guide } from './guide'
import { Voice } from './voice'

const faq = [
  [
    'What does TimelyScreen do?',
    'You set limits in Apple’s Screen Time settings. TimelyScreen guides you through entering a new four-digit Screen Time passcode and holds it until your chosen end date. Your phone stays usable. TimelyScreen cannot read your usage, change settings remotely or verify that limits are active.',
  ],
  [
    'Can I use this on my own iPhone or iPad?',
    'Yes. Use a device you own and manage yourself. Open the guide on a computer or second device so you can follow along in Settings. For family-managed devices or devices controlled by an employer, ask the administrator instead.',
  ],
  [
    'What if I need access early?',
    'Keep Apple Account recovery enabled. For urgent access, use Change Screen Time Passcode in Settings and follow Apple’s recovery prompts. TimelyScreen cannot release an active code early. Anyone who remembers or records the code may still change their settings.',
  ],
  [
    'What happens when my time is up?',
    'Sign in, open My devices and reveal your passcode. In Screen Time settings, use it to change or turn off the passcode. Your limits remain in place until you change them.',
  ],
  [
    'What information do you store?',
    'For signed-in setups, we store your email, device nickname, duration, release time and encrypted Screen Time code. Your browser receives instructions during setup. Anyone recording or inspecting them could reconstruct your code. Device settings and block lists stay in your tab. We never need your Apple Account credentials or device unlock code. Practice sessions stay in this tab.',
  ],
]
const steps = [
  [
    Settings2,
    'Choose your limits',
    'Pick the apps and websites you want to spend less time on in Apple’s Screen Time settings.',
  ],
  [
    LockKeyhole,
    'Set your passcode',
    'Practice with the keypad. Then follow spoken clues and backspaces to enter a random code twice without seeing it.',
  ],
  [
    Timer,
    'Get your code back',
    'When your timer ends, reveal the code in your dashboard and adjust your limits whenever you like.',
  ],
] as const
const phases = ['device', 'duration', 'limits', 'audio', 'confirm'] as const
type View =
  | (typeof phases)[number]
  | 'home'
  | 'login'
  | 'signup'
  | 'devices'
  | 'recover'
  | 'unlock'
  | 'extend'
  | 'reveal'
  | 'forgot'
  | 'reset'
const date = (t: number) =>
  new Date(t).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  })
function remaining(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return [
    Math.floor(seconds / 86400) + 'd',
    (Math.floor(seconds / 3600) % 24) + 'h',
    (Math.floor(seconds / 60) % 60) + 'm',
    (seconds % 60) + 's',
  ].join(' ')
}
function Brand({ click }: { click: () => void }) {
  return (
    <button className="brand" onClick={click}>
      <img src="/icon.svg" width="36" height="36" alt="" />
      TimelyScreen
    </button>
  )
}
function Checks({ options, change }: { options: string[]; change: (valid: boolean) => void }) {
  const [values, set] = useState<number[]>([])
  return (
    <>
      {options.map((label, i) => (
        <label className="agree" key={i}>
          <input
            type="checkbox"
            checked={values.includes(i)}
            onChange={(e) => {
              const next = e.target.checked ? [...values, i] : values.filter((x) => x !== i)
              set(next)
              change(next.length === options.length)
            }}
          />
          {label}
        </label>
      ))}
    </>
  )
}
export default function App() {
  const [v, setView] = useState<View>('home'),
    [menu, open] = useState(false),
    [practice, simulate] = useState(false)
  const [account, user] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState('')
  const [message, tell] = useState(''),
    [busy, wait] = useState(false),
    [notice, note] = useState('')
  const [type, choose] = useState('iPhone'),
    [name, nickname] = useState(''),
    [days, duration] = useState(7)
  const [list, devices] = useState<Device[]>([]),
    [item, select] = useState<Device | null>(null),
    [pin, setPin] = useState(''),
    [accepted, accept] = useState(false)
  const sample = useRef('')
  const identity = useRef<string | null>(null)
  const [clock, tick] = useState(0),
    offset = useRef(0),
    running = useRef(false)
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, s) => {
      const incoming = s?.user.id ?? null
      if (identity.current && identity.current !== incoming) {
        setPin('')
        devices([])
        select(null)
        simulate(false)
        setView('home')
      }
      identity.current = incoming
      user(s?.user.email || '')
      if (event === 'PASSWORD_RECOVERY') {
        setView('reset')
        setPassword('')
      }
      if (event === 'SIGNED_OUT') {
        simulate(false)
        devices([])
        setPin('')
        setView('home')
        select(null)
      }
    })
    tick(Date.now())
    const timer = setInterval(() => tick(Date.now() + offset.current), 1000)
    return () => {
      data.subscription.unsubscribe()
      clearInterval(timer)
    }
  }, [])
  function go(to: View) {
    tell('')
    note('')
    accept(false)
    setView(to)
    open(false)
    if (to !== 'reveal') setPin('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function home() {
    if (busy) return
    if (
      v === 'audio' &&
      item &&
      !practice &&
      !confirm('Stop voice setup? Return to My devices to check your saved setup.')
    )
      return
    sample.current = ''
    simulate(false)
    select(null)
    setPassword('')
    devices([])
    go('home')
  }
  async function run(fn: () => Promise<void>) {
    if (running.current) return
    running.current = true
    wait(true)
    tell('')
    note('')
    try {
      await fn()
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      running.current = false
      wait(false)
    }
  }
  async function load() {
    const result = await manage('list')
    offset.current = Date.parse(result.now) - Date.now()
    tick(Date.parse(result.now))
    devices(result.items)
    go('devices')
  }
  function start(demo = false) {
    sample.current = ''
    simulate(demo)
    nickname('')
    choose('iPhone')
    duration(7)
    select(null)
    devices([])
    go(demo || account ? 'device' : 'signup')
  }
  async function auth() {
    const credentials = { email: email.trim(), password }
    if (v === 'forgot') {
      const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: location.origin,
      })
      if (error) throw error
      go('login')
      note('If your email is registered, check your inbox for a reset link.')
      return
    }
    if (v === 'reset') {
      const { error } = await db.auth.updateUser({ password })
      if (error) throw error
      setPassword('')
      await load()
      return
    }
    if (v === 'signup') {
      const { data, error } = await db.auth.signUp({
        ...credentials,
        options: { emailRedirectTo: location.origin },
      })
      if (error) throw error
      setPassword('')
      if (!data.session) {
        go('login')
        note('Check your email to confirm your account, then sign in here.')
        return
      }
    } else {
      const { error } = await db.auth.signInWithPassword(credentials)
      if (error) throw error
      setPassword('')
    }
    await load()
  }

  async function prepare(): Promise<Device> {
    const record = {
      device: name.trim() || 'My ' + type,
      days,
      unlock: null,
      id: 'practice',
      issued: false,
      seen: false,
    }
    if (!practice) {
      const owner = identity.current
      record.id = (await manage('prepare', undefined, record.device, days)).id
      if (owner !== identity.current) throw Error('Sign in again to resume.')
    }
    select(record)
    return record
  }
  async function retry() {
    if (!item || !accepted) return
    const { id } = await manage('restart', item.id)
    select({ ...item, id, issued: false })
    go('audio')
  }
  async function reveal() {
    if (!item) return
    const owner = identity.current
    const code = practice ? sample.current : (await manage('reveal', item.id)).pin
    if (owner !== identity.current) return
    if (!/^\d{4}$/.test(code)) throw Error('Could not retrieve the code. Refresh your devices.')
    devices(list.map((r) => (r.id === item.id ? { ...r, seen: true } : r)))
    setPin(code)
    go('reveal')
  }
  async function activate() {
    if (!item || !accepted) return
    if (practice) {
      const now = Date.now() + offset.current
      tick(now)
      devices([{ ...item, days, unlock: new Date(now + 15000).toISOString() }])
      go('devices')
      return
    }
    if (v === 'extend') await manage('extend', item.id, undefined, days)
    else await manage('activate', item.id)
    go('devices')
    devices([])
    await load()
  }
  const index = phases.findIndex((x) => x === v)
  const authView = ['login', 'signup', 'forgot', 'reset'].includes(v)
  return (
    <>
      <header className={v === 'home' ? '' : 'plain'}>
        <div className="wrap nav">
          <Brand click={home} />
          {v === 'home' ? (
            <>
              <nav className={menu ? 'expanded' : ''}>
                <a onClick={() => open(false)} href="#how">
                  How it works
                </a>
                <a onClick={() => open(false)} href="#faq">
                  FAQ
                </a>
              </nav>
              <div className="actions">
                <button className="sign" onClick={() => (account ? run(load) : go('login'))}>
                  {account ? 'My devices' : 'Sign in'}
                </button>
                <button className="primary small" onClick={() => start()}>
                  Get started
                </button>
                <button
                  aria-label="Toggle menu"
                  aria-expanded={menu}
                  className="menu"
                  onClick={() => open(!menu)}
                >
                  {menu ? <X /> : <Menu />}
                </button>
              </div>
            </>
          ) : (
            <button className="exit" disabled={busy} onClick={home}>
              {practice ? 'Exit demo' : 'Home'} <X size={17} />
            </button>
          )}
        </div>
      </header>
      {v === 'home' ? (
        <main>
          <section className="hero">
            <div className="wrap">
              <div className="intro">
                <h1>
                  Less scrolling.
                  <br />
                  <em>More living.</em>
                </h1>
                <p>
                  Block adult websites, limit distracting apps and lock in your choices with a random
                  Screen Time code for iPhone or iPad.
                </p>
                <div className="ctas">
                  <button className="primary" onClick={() => start()}>
                    Get started
                  </button>
                  <button className="demo" onClick={() => start(true)}>
                    <span>
                      <Play fill="currentColor" size={14} />
                    </span>
                    Try a demo
                  </button>
                </div>
                {message && <p role="alert">{message}</p>}
              </div>
            </div>
          </section>
          <section id="how" className="wrap how">
            <h2>How it works</h2>
            <div className="steps">
              {steps.map(([Icon, title, desc]) => (
                <article key={title}>
                  <span className="mark">
                    <Icon size={27} strokeWidth={1.7} />
                  </span>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </article>
              ))}
            </div>
          </section>
          <section className="faq" id="faq">
            <div className="wrap">
              <h2>Common questions</h2>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <ChevronDown />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
          <footer className="wrap">
            <Brand click={home} />
            <a href="/audio-credits.txt" target="_blank" rel="noreferrer">
              Audio credits
            </a>
            <button onClick={() => start(true)}>Try a demo</button>
          </footer>
        </main>
      ) : (
        <main className="back">
          <section className="card">
            {practice && (
              <div className="preview">
                <MonitorSmartphone size={18} />
                Practice only · No settings will change
              </div>
            )}
            {index >= 0 && (
              <div className="progress" aria-label={'Step ' + (index + 1) + ' of 5'}>
                {phases.map((x, i) => (
                  <i key={x} className={i <= index ? 'on' : ''} />
                ))}
              </div>
            )}
            {authView && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  run(auth)
                }}
              >
                <h2>
                  {v === 'forgot'
                    ? 'Reset your password'
                    : v === 'reset'
                      ? 'Choose a new password'
                      : v === 'login'
                        ? 'Welcome back'
                        : 'Create your account'}
                </h2>
                <p>
                  {v === 'login'
                    ? 'Sign in to manage your devices and retrieve available codes.'
                    : 'Use an email you can access even when your Screen Time limits are on.'}
                </p>
                {notice && (
                  <div className="well" role="status">
                    {notice}
                  </div>
                )}
                {v !== 'reset' && (
                  <label>
                    Email address
                    <input
                      autoComplete="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                )}
                {v !== 'forgot' && (
                  <label>
                    Password
                    <input
                      type="password"
                      autoComplete={v === 'login' ? 'current-password' : 'new-password'}
                      minLength={v === 'login' ? 1 : 10}
                      placeholder={v === 'signup' ? 'At least 10 characters' : ''}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </label>
                )}
                <button className="primary full" disabled={busy}>
                  {busy
                    ? 'Please wait…'
                    : v === 'forgot'
                      ? 'Email reset link'
                      : v === 'reset'
                        ? 'Save new password'
                        : v === 'signup'
                          ? 'Create account'
                          : 'Sign in'}
                </button>
                {v === 'login' && (
                  <button
                    type="button"
                    className="link"
                    disabled={busy}
                    onClick={() => {
                      setPassword('')
                      go('forgot')
                    }}
                  >
                    Forgot password?
                  </button>
                )}
                <button
                  type="button"
                  className="link"
                  disabled={busy}
                  onClick={() => {
                    setPassword('')
                    go(v === 'login' ? 'signup' : 'login')
                  }}
                >
                  {v === 'login' ? 'Create an account' : 'Return to sign in'}
                </button>
                <button type="button" disabled={busy} className="link" onClick={() => start(true)}>
                  Try without an account
                </button>
              </form>
            )}
            {v === 'device' && (
              <>
                <h2>Choose your device</h2>
                <p>Use your own device. Follow along on a second screen if you can.</p>
                <div className="pair">
                  {['iPhone', 'iPad'].map((t) => (
                    <button key={t} aria-pressed={t === type} onClick={() => choose(t)}>
                      {t === 'iPhone' ? <Smartphone /> : <Tablet />}
                      {t}
                    </button>
                  ))}
                </div>
                <label>
                  Device nickname
                  <input
                    maxLength={48}
                    value={name}
                    placeholder={'My ' + type}
                    onChange={(e) => nickname(e.target.value)}
                  />
                </label>
                <details>
                  <summary>
                    How setup works <ChevronDown />
                  </summary>
                  <p>
                    Allow 10–20 minutes with your device. Choose a duration, set up and test your
                    restrictions, then use the voice guide to protect them. Only your final confirmation
                    starts the timer.
                  </p>
                </details>
                <button className="primary full" onClick={() => go('duration')}>
                  Continue
                </button>
                {!practice && (
                  <button className="link" onClick={() => run(load)}>
                    My devices
                  </button>
                )}
              </>
            )}
            {(v === 'duration' || v === 'extend') && (
              <>
                <h2>{v === 'extend' ? 'Extend your lock' : 'Choose a duration'}</h2>
                <p>
                  {v === 'extend' ? item?.device : name.trim() || 'My ' + type} ·{' '}
                  {practice ? 'The demo uses 15 seconds.' : 'Your timer begins when you confirm.'}
                </p>
                <label>
                  Hold the code for{' '}
                  <strong>
                    {days} {days === 1 ? 'day' : 'days'}
                  </strong>
                  <input
                    aria-label="Days"
                    type="range"
                    min="1"
                    max="365"
                    value={days}
                    onChange={(e) => {
                      duration(+e.target.value)
                      accept(false)
                    }}
                  />
                </label>
                <div className="pair presets">
                  {[1, 7, 21, 30, 90, 365].map((d) => (
                    <button
                      key={d}
                      aria-pressed={days === d}
                      onClick={() => {
                        duration(d)
                        accept(false)
                      }}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
                <div className="well">
                  <div className="date">
                    <CalendarDays size={19} />
                    If started today
                  </div>
                  <b>
                    {date(clock)} → {date(clock + (practice ? 15000 : days * 86400000))}
                  </b>
                </div>
                <details>
                  <summary>
                    Commitment terms <ChevronDown />
                  </summary>
                  <p>
                    Only set this up on your own device. TimelyScreen holds a code. Apple applies the
                    restrictions. You can’t retrieve the code here until the deadline. You may still
                    remember the prompts or use Apple recovery. Keep independent access to your account
                    and essential services.
                  </p>
                </details>
                <label className="agree">
                  <input type="checkbox" checked={accepted} onChange={(e) => accept(e.target.checked)} />
                  {practice
                    ? 'I understand this is a simulation.'
                    : 'I agree to the terms and understand the ' +
                      days +
                      '-day timer cannot be shortened here.'}
                </label>
                <button
                  className="primary full"
                  disabled={!accepted || busy}
                  onClick={() => (v === 'extend' ? run(activate) : go('limits'))}
                >
                  {v === 'extend' ? 'Confirm extension' : 'Choose restrictions'}
                </button>
                <button
                  className="link"
                  disabled={busy}
                  onClick={() => go(v === 'extend' ? 'devices' : 'device')}
                >
                  Back
                </button>
              </>
            )}
            {(v === 'limits' || v === 'audio') && (
              <div hidden={v !== 'limits'}>
                <Guide demo={practice} back={() => go('duration')} done={() => go('audio')} />
              </div>
            )}
            {v === 'audio' && (
              <Voice
                item={item}
                demo={practice}
                create={prepare}
                back={() => (item ? run(load) : go('limits'))}
                recover={() => go('recover')}
                complete={(code) => {
                  if (practice) {
                    sample.current = code
                    select({
                      device: name.trim() || 'My ' + type,
                      days,
                      unlock: null,
                      id: 'practice',
                      issued: true,
                      seen: false,
                    })
                  }
                  go('confirm')
                }}
              />
            )}
            {v === 'recover' && item && (
              <>
                <h2>Did the code take?</h2>
                <p>
                  Check Settings → Screen Time on {item.device}. Look under Passcode & Management if
                  shown.
                </p>
                <div className="well">
                  <b>Change Screen Time Passcode</b>The code is already set. Keep this setup and finish
                  confirmation. If you’re unsure, keep the saved setup and use Apple recovery to check
                  before replacing it.
                  <button className="primary full" onClick={() => go('confirm')}>
                    Continue with saved setup
                  </button>
                </div>
                <div className="well">
                  <b>Lock Screen Time Settings</b>Cancel any unfinished keypad entry. Only start over if
                  you see the option to set a new passcode.
                  <label className="agree">
                    <input
                      type="checkbox"
                      checked={accepted}
                      onChange={(e) => accept(e.target.checked)}
                    />
                    My device has no Screen Time passcode. Discard the previous instructions.
                  </label>
                  <button className="secondary" disabled={!accepted || busy} onClick={() => run(retry)}>
                    Generate a new code
                  </button>
                </div>
                <button className="link" disabled={busy} onClick={() => run(load)}>
                  Keep setup and return to devices
                </button>
              </>
            )}
            {v === 'confirm' && item && (
              <>
                <h2>Verify your setup</h2>
                <p>
                  {item.device} · {practice ? '15-second demo' : item.days + ' day commitment'}
                </p>
                <div className="well">
                  <ShieldCheck />
                  <b>{practice ? 'Practice complete' : 'Test before you commit'}</b>
                  {practice
                    ? 'Your sample will stay hidden until the demo ends. No device settings were changed.'
                    : 'Check that example.org is still restricted if you added it. Tap Allow Website and cancel at the code prompt. For app limits and downtime, verify blocking is enabled. If a change needs the code, use Apple recovery to reset, then start fresh.'}
                </div>
                <Checks
                  change={accept}
                  options={
                    practice
                      ? ['I’m ready to try the timer.']
                      : [
                          'Both entries worked. I see Change Screen Time Passcode.',
                          'I set up recovery using my own Apple Account in Settings.',
                          'I tested the restrictions and can reach essential services.',
                          'I did not save the code. Hold it until my timer ends.',
                        ]
                  }
                />
                <button
                  className="primary full"
                  disabled={busy || !accepted}
                  onClick={() => run(activate)}
                >
                  Start timer
                </button>
                {!practice && (
                  <button className="link" disabled={busy} onClick={() => go('recover')}>
                    Something went wrong
                  </button>
                )}
              </>
            )}
            {v === 'devices' && (
              <>
                <h2>My devices</h2>
                <p>{practice ? 'This timer runs only in the demo.' : account}</p>
                {!list.length && !busy && !message && (
                  <div className="well">
                    <Smartphone />
                    Add a device to start your first commitment.
                  </div>
                )}
                {message && !practice && (
                  <button className="link" onClick={() => run(load)}>
                    Reload dashboard
                  </button>
                )}
                {list.map((record) => {
                  const left = record.unlock ? Date.parse(record.unlock) - clock : 0
                  return (
                    <div className="well" key={record.id}>
                      <strong>{record.device}</strong>
                      <span>
                        {practice ? '15-second demo · Simulates ' : ''}
                        {record.days} {record.days === 1 ? 'day' : 'days'}
                        {record.unlock && !practice
                          ? ' · ' +
                            date(Date.parse(record.unlock) - record.days * 86400000) +
                            ' – ' +
                            date(Date.parse(record.unlock))
                          : ''}
                      </span>
                      {!record.unlock ? (
                        'Setup in progress'
                      ) : left > 0 ? (
                        <>
                          <span className="date">
                            <LockKeyhole size={18} />
                            Code available in
                          </span>
                          <b className="timer">{remaining(left)}</b>
                        </>
                      ) : (
                        <span className="date">
                          <Check size={18} />
                          Your code is available
                        </span>
                      )}
                      {left <= 0 && (
                        <button
                          className="primary full"
                          disabled={busy}
                          onClick={() => {
                            select(record)
                            go(record.unlock ? 'unlock' : record.issued ? 'recover' : 'audio')
                          }}
                        >
                          {record.unlock ? 'Unlock device' : 'Resume setup'}
                        </button>
                      )}
                      {record.unlock && left <= 0 && !record.seen && (
                        <button
                          className="secondary"
                          onClick={() => {
                            select(record)
                            duration(record.days)
                            go('extend')
                          }}
                        >
                          Extend duration
                        </button>
                      )}
                      {practice && left > 0 && (
                        <button
                          className="secondary"
                          onClick={() => devices([{ ...record, unlock: new Date(clock).toISOString() }])}
                        >
                          Skip to end
                        </button>
                      )}
                      {!practice && left <= 0 && (!record.unlock || record.seen) && (
                        <button
                          className="link"
                          disabled={busy}
                          onClick={() => {
                            if (
                              confirm(
                                'This permanently deletes the saved code. Only continue if this device no longer uses it.',
                              )
                            )
                              run(async () => {
                                await manage('remove', record.id)
                                await load()
                              })
                          }}
                        >
                          Remove saved setup
                        </button>
                      )}
                    </div>
                  )
                })}
                {!practice && (
                  <>
                    <button
                      className="primary full"
                      disabled={busy || list.length >= 6}
                      onClick={() => start()}
                    >
                      Add a device
                    </button>
                    <button className="link" disabled={busy} onClick={() => run(load)}>
                      Refresh devices
                    </button>
                    <button
                      className="link"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const { error } = await db.auth.signOut({ scope: 'local' })
                          if (error) throw error
                          home()
                        })
                      }
                    >
                      Sign out
                    </button>
                  </>
                )}
              </>
            )}
            {v === 'unlock' && item && (
              <>
                <h2>Unlock {item.device}</h2>
                <p>
                  Your time is up. Revealing the code ends the option to extend this commitment. Your
                  device settings stay in place until you change them.
                </p>
                <div className="code" aria-label="Hidden code">
                  ••••
                </div>
                <button className="primary full" disabled={busy} onClick={() => run(reveal)}>
                  Reveal code
                </button>
                <button className="link" disabled={busy} onClick={() => go('devices')}>
                  Back to devices
                </button>
              </>
            )}
            {v === 'reveal' && (
              <>
                <h2>{practice ? 'Demo complete' : 'Your Screen Time code'}</h2>
                <p>{item?.device}</p>
                <div className="code">{pin}</div>
                <p>
                  {practice
                    ? 'This sample code is for practice only. No limits were applied.'
                    : 'Use this code in Settings → Screen Time → Passcode & Management → Change Screen Time Passcode. On older versions, look directly under Screen Time. Choose Turn Off Screen Time Passcode and enter the code. To lift a block, change Web Content, App Limits or Downtime separately. Only remove this saved setup after the code is off.'}
                </p>
                <button className="primary full" onClick={() => (practice ? home() : go('devices'))}>
                  {practice ? 'Finish demo' : 'Hide and return to devices'}
                </button>
              </>
            )}
            {message && <p role="alert">{message}</p>}
            {!practice && !authView && (
              <a
                className="support"
                href="https://support.apple.com/en-ca/102677"
                target="_blank"
                rel="noreferrer"
              >
                <CircleHelp size={16} />
                Apple passcode recovery
              </a>
            )}
          </section>
        </main>
      )}
    </>
  )
}
