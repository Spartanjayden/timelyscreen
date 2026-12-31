'use client'
import { trialDays } from '@/lib/plans'
import { useEffect, useState } from 'react'
import { accountPassword } from '@/lib/actions'
import { blocker, clearDraft, loadDraft } from '@/lib/draft'
import { dayCount } from '@/lib/format'
import { checkPath, temporary } from '@/lib/guide'
import { kindName, osName, type Device, type Os } from '@/lib/types'
import { forgetSites, Version } from './choices'
import { closedFor, listOf } from './describe'
import { StopEarly } from './emergency'
import { SecondAccountNote } from './new-device'
import { PasscodeSetup } from './passcode'
import { Setup } from './setup'
import { SaveSpare } from './spare'
import { Problem, Track } from './ui'
import { useOp } from './use-op'
import { Remaining, When } from './when'

type Ops = ReturnType<typeof useOp>
const top = () => window.scrollTo({ top: 0, behavior: 'instant' })

/** The one setup, then what they are agreeing to. Someone who chose it before signing up starts at the second. */
export function LockdownChoices({ device, maxDays, open, onDone }: { device: Device; maxDays: number; open: string[]; onDone: () => void }) {
  const { op, busy, error, setError } = useOp(device.id)
  const fresh = device.status === 'draft' && !Object.keys(device.restrictions).length
  const max = maxDays || 1
  const name = kindName[device.kind], can = (v: Os) => open.includes(`${device.kind}:${v}`)
  const [review, setReview] = useState(false)
  const [reddit, setReddit] = useState(!!device.restrictions.reddit)
  const [os, setOs] = useState<Os>(device.os)
  const [days, setDays] = useState(Math.min(device.days ?? 7, max))
  const [asked, setAsked] = useState(0)
  const [terms, setTerms] = useState(false)
  useEffect(() => {
    const d = fresh ? loadDraft() : null
    if (!d) return
    setReddit(!!d.restrictions.reddit || d.sites.includes('reddit.com')); setDays(Math.min(d.days, max)); setAsked(d.days); setReview(can(device.os))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const closed = !can(os), r = blocker(reddit)
  const go = (v: boolean) => { setError(''); setReview(v); top(); setTimeout(() => document.querySelector('h1')?.focus(), 0) }
  async function save() {
    const x = await op('configure', { days, restrictions: r, terms, os, rules: '3' })
    if (!x?.ok) return
    forgetSites(device.id); clearDraft(); onDone(); top()
  }
  const short = asked > max && <> Yours is {dayCount(days)} instead of {dayCount(asked)}.</>
  return <div className="narrow setup stack">
    <Track at={0} />
    {!review ? <>
      <h1 tabIndex={-1}>Set up {device.name}</h1>
      <Setup reddit={reddit} onReddit={setReddit} days={days} max={max} onDays={setDays} note={maxDays < 365 && <p className="small soft">Your {max === trialDays ? 'free trial' : 'plan'} covers up to {dayCount(max)} at a time.{max === trialDays && ' Longer ones open with your first payment.'}{short}</p>} />
      <Version kind={device.kind} os={os} onChange={(v) => { setError(''); setOs(v) }} />
      {closed && <p className="note warn" role="status"><b>Not available yet.</b> {closedFor(name, os)}</p>}
    </> : <>
      <h1 tabIndex={-1}>Check your lockdown</h1>
      <dl className="facts">
        <dt>Device</dt><dd>{device.name}, {osName(device.kind, os)}</dd>
        <dt>Blocked</dt><dd>{listOf(r)}</dd>
        <dt>Hours</dt><dd>24 hours a day, every day</dd>
        <dt>Length</dt><dd>{dayCount(days)}, starting when you activate it{asked > max && <span className="soft small"><br />Your {max === trialDays ? 'free trial' : 'plan'} covers up to {dayCount(max)} at a time.{max === trialDays && ' Longer ones open with your first payment.'}{short}</span>}</dd>
      </dl>
      <SecondAccountNote />
      <div className="note stack tight">
        <p><b>What you’re agreeing to</b></p>
        <ul>
          <li>Until your date, you can’t install any app, or add or remove accounts on your {name}.</li>
          <li>You can’t shorten a lockdown once it starts.</li>
          <li>We store your passcode and the second account’s password, encrypted. You get them back on your date.</li>
          <li>To stop early, you ask, wait 72 hours, then open the passcode within 12 hours.</li>
          <li>If something is wrong, such as safety, health or a fault, say so in the request. A person can open it sooner.</li>
          <li>Until you activate it, you can stop at once.</li>
          <li>You could still get around it by remembering the passcode, resetting the second account with Apple, erasing the {name} or using another device. Apple’s filter also misses some sites, and can’t change what apps show inside.</li>
        </ul>
      </div>
      <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>This is my own device, I manage it, and I agree to this lockdown and the <a href="/terms" target="_blank">terms</a>.</span></label>
    </>}
    <Problem>{error}</Problem>
    <div className="actions">
      {!review ? <button className="btn" disabled={closed} onClick={() => go(true)}>Continue</button>
        : <button className="btn" disabled={!terms || busy} onClick={save}>{busy ? 'Saving…' : 'Start setting up'}</button>}
      {review ? <button className="link" onClick={() => go(false)}>Change something</button> : <a className="link" href="/dashboard">Finish later</a>}
    </div>
  </div>
}

/** Kept in memory only, and only while it is on screen. Plain text, so that browsers do not offer to save it. */
function Password({ id, ops, onShown, copy }: { id: string; ops: Ops; onShown?: (earlier: string[]) => void; copy?: boolean }) {
  const [shown, setShown] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  async function show() {
    const r = await ops.run(() => accountPassword(id), false)
    if (r?.ok) { setShown(r.data.password); onShown?.(r.data.earlier) }
  }
  if (!shown) return <div><button className="btn alt" disabled={ops.busy} onClick={show}>{ops.busy ? 'One moment…' : 'Show the password'}</button></div>
  return <div className="stack tight">
    <p className="nums" data-testid="password" translate="no" style={{ fontSize: '1.35rem', fontWeight: 700, overflowWrap: 'anywhere' }}>{shown}</p>
    <p className="small soft">Capital D, then small letters and numbers. Include the dashes.</p>
    <div className="actions">
      {copy && <button className="link" onClick={async () => { try { await navigator.clipboard.writeText(shown); setSaid('Copied. Copy something else when you’re done.') } catch { setSaid('Your browser didn’t allow copying. Type it instead.') } }}>Copy</button>}
      <button className="link" onClick={() => { setShown(null); setSaid('') }}>Hide it</button><span role="status" className="small">{said}</span>
    </div>
  </div>
}

export function SecondAccount({ device, onEdit }: { device: Device; onEdit: () => void }) {
  const ops = useOp(device.id), { op, busy, error } = ops
  const [earlier, setEarlier] = useState<string[]>([])
  const [again, setAgain] = useState(false)
  const [seen, setSeen] = useState(false)
  const [on, setOn] = useState<number[]>([])
  const name = kindName[device.kind], change = earlier.length > 0 && !again
  const checks = [
    [change ? 'The account now uses the new password' : 'The account exists, with this password', 'You can sign in to it at account.apple.com.'],
    ['I wrote its email address on paper', 'We don’t store it, so we can’t look it up for you.'],
    ['I didn’t save the password', 'Not in a browser, an app or a photo.'],
  ]
  return <div className="narrow setup stack">
    <Track at={1} />
    <h1>{change ? 'Use your second Apple Account again' : 'Create your second Apple Account'}</h1>
    <p>This account is only for resetting your Screen Time passcode. We keep its password until your date.</p>
    <section className="stack tight"><h2>1. Get the password</h2>
      <p>You’ll see it once more near the end of setup, then not until your date.</p>
      <Password copy id={device.id} ops={ops} onShown={(e) => { setSeen(true); setEarlier(e) }} />
    </section>
    <section className="stack tight"><h2>{change ? '2. Change it with Apple' : '2. Create the account'}</h2>
      {change ? <>
        <ol>
          <li>Go to <a href="https://account.apple.com" target="_blank" rel="noreferrer">account.apple.com</a>, and sign in to the second account you made last time.</li>
          <li>Its password was <b className="nums" translate="no">{earlier[0]}</b>.</li>
          <li>Open Sign-In and Security, then Password, and change it to the new one above.</li>
        </ol>
        <div><button className="link" onClick={() => setAgain(true)}>Create a new account instead</button></div>
      </> : <ol>
        <li>Go to <a href="https://account.apple.com" target="_blank" rel="noreferrer">account.apple.com</a>, on another screen if you can, and choose Create Your Apple Account.</li>
        <li>Use your real name and birthday. Apple may ask for them if you need to recover the account.</li>
        <li>Enter an email address that isn’t already an Apple Account.</li>
        <li>Enter the password above, then finish Apple’s steps. No payment method is needed.</li>
      </ol>}
      <p className="note"><b>If anything offers to save the password, say no.</b> Never sign in to this account on your {name}. Your everyday account stays as it is.</p>
    </section>
    <div className="options">{checks.map(([t, d], i) => <label className="option" key={i}><input type="checkbox" disabled={!seen} checked={on.includes(i)} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} /><span><b>{t}</b><small>{d}</small></span></label>)}</div>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={on.length < checks.length || busy} onClick={async () => { if ((await op('account_ready', { confirmed: true }))?.ok) top() }}>{busy ? 'Saving…' : 'Continue'}</button><button className="link" onClick={onEdit}>Back</button></div>
    <div>
      <details><summary>What do you store?</summary><p>The password we made, encrypted. We don’t store the account’s email address, and we never ask for your everyday Apple password.</p></details>
      <details><summary>I already made one for another device</summary><p>Each device needs its own. If two devices shared an account, one ending would unlock both.</p></details>
      <details><summary>Apple won’t let me create it</summary><p>Apple limits how many accounts a person or phone number can have. Try again tomorrow, or <a href="/support?topic=setup" target="_blank">contact us</a>. Nothing is locked yet.</p></details>
    </div>
  </div>
}

/** Everything between the voice and the start. The server refuses to start without the check and the file. */
export function Activate({ device, ops }: { device: Device; ops: Ops }) {
  const { op, busy, error, router } = ops
  const name = kindName[device.kind], r = device.restrictions
  const [added, setAdded] = useState(false)
  const [checking, setChecking] = useState<'play' | 'ask' | null>(null)
  const [on, setOn] = useState<number[]>([])
  const [ends, setEnds] = useState('')
  const refresh = () => router.refresh()
  useEffect(() => { setEnds(new Date(Date.now() + (device.days ?? 0) * 864e5).toISOString()) }, [device.days, device.spareSaved])
  const step = !device.provedAt && !added ? 'account' : !device.provedAt ? 'check' : !device.spareSaved ? 'spare' : 'final'
  useEffect(() => { top(); document.querySelector('h1')?.focus() }, [step, checking])
  const wrong = <button className="link" disabled={busy} onClick={() => op('interrupted')}>Something isn’t right</button>

  if (checking === 'play') return <PasscodeSetup check device={device} ops={ops} onLive={() => {}} onHeard={() => { setChecking('ask'); refresh() }} practiced />
  if (checking === 'ask') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Did the page open?</h1>
    <p>If the keypad closed and you saw {checkPath(device.kind).at(-1)}, we hold the right passcode.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={busy} onClick={async () => { if ((await op('proved'))?.ok) setChecking(null) }}>Yes, it opened</button><button className="btn alt" onClick={() => setChecking('play')}>I lost my place</button></div>
    <details><summary>It said the passcode was wrong</summary><div className="stack tight"><p>Try once more, in case you missed a tap. If it’s refused again, stop here. We’ll show you the passcode so that you can remove it and start over. Nothing has started.</p><div>{wrong}</div></div></details>
  </>
  if (step === 'account') return <>
    <Track at={2} />
    <h1 tabIndex={-1}>Add your second Apple Account</h1>
    <p>Your {name} is asking for an Apple Account that can reset the passcode. Enter the second one here, <b>not your everyday one</b>.</p>
    <ol><li>Type the email address you wrote on paper.</li><li>Type this password.</li><li>If Apple sends a code, enter it. If your {name} offers to save the password, say no.</li></ol>
    <Password id={device.id} ops={ops} />
    <p className="note small">This is the last time you’ll see it before your date.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" onClick={() => setAdded(true)}>My {name} accepted it</button>{wrong}</div>
    <div>
      <details><summary>My {name} isn’t asking for an account</summary><p>It only asks right after the passcode changes. Choose “Something isn’t right” to set a new passcode, and it will ask again. Your second account stays the same.</p></details>
      <details><summary>It refuses the password</summary><p>Check the capital D at the start, and the dashes. If it’s still refused, check at account.apple.com that the account uses this password.</p></details>
      <details><summary>My {name} said the passcodes didn’t match</summary><p>Your passcode is still {temporary}. Cancel the keypad and choose “Something isn’t right” to start again with a new one.</p></details>
    </div>
  </>
  if (step === 'check') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Check the lock</h1>
    <p>Follow the voice once more to unlock Screen Time. This confirms that the passcode we hold matches the one on your {name}.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" onClick={() => setChecking('play')}>Check the lock</button>{wrong}</div>
    <div><button className="link" onClick={() => setAdded(false)}>Back to the second account</button></div>
  </>
  if (step === 'spare') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Save your sealed file</h1>
    <p role="status"><b>Checked. The lock opened.</b></p>
    <p>This sealed file holds your passcode and the second account’s password, in case DETOXX ever closes. {device.sealedUntil && <>Nobody can open it before <b><When at={device.sealedUntil} day /></b>, including us.</>} Don’t keep it only on this {name}.</p>
    {device.sealedUntil ? <SaveSpare device={device} done={refresh} /> : <div className="stack tight"><p className="note warn">We couldn’t make the file. Check the lock again to make a new one.</p><div><button className="btn alt" onClick={() => setChecking('play')}>Check the lock again</button></div></div>}
    <Problem>{error}</Problem>
    <div>{wrong}</div>
  </>

  const mine = [
    ...(r.web ? [['The filter works', `Open example.org in Safari${r.reddit ? ', then reddit.com. Both' : '. It'} should say the website is restricted.`]] : []),
    ...(r.install ? [['New apps are blocked', 'The App Store is gone, or won’t install anything.']] : []),
    ...(device.os === '26' && (r.limits || r.schedule) ? [['Blocking is on for my limits', `Look in ${[r.limits && 'App Limits (Block at End of Limit)', r.schedule && 'Downtime (Block at Downtime)'].filter(Boolean).join(' and ')}.`]] : []),
    ...(r.web ? [['Other browsers are gone', `Safari is the only browser on this ${name}${r.reddit ? ', and the Reddit app is deleted' : ''}.`]] : []),
    ['Screen Time asks for a passcode', `Try to change a restriction. ${temporary} no longer works. Press Cancel.`],
    ['My second account is set for recovery', `Your everyday account is still signed in, and Find My is on.`],
    ['Everything I need still opens', 'Phone, maps, bank, health, work and sign-in codes.'],
  ]
  const ours: [string, boolean][] = [
    ['Your passcode and the second account’s password are stored, and we can read them back', !!device.held],
    ['The passcode we hold opened your lock', !!device.provedAt],
    ['Your sealed file was downloaded', !!device.spareSaved],
  ]
  return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Final checks</h1>
    <p>Nothing has started yet. Try each of these on your {name}, then tick it. We can’t check them for you.</p>
    <section className="stack tight"><h2>You check</h2>
      <div className="options">{mine.map(([t, d], i) => <label className="option" key={t}><input type="checkbox" checked={on.includes(i)} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} /><span><b>{t}</b><small>{d}</small></span></label>)}</div>
    </section>
    <section className="stack tight"><h2>We checked</h2>
      <ul>{ours.map(([t, ok]) => <li key={t}>{t}. <b>{ok ? 'Yes' : 'No'}</b></li>)}<li>If you activate it now, it ends on <b>{ends && <When at={ends} />}</b></li></ul>
      {!device.held && <p className="note bad">We couldn’t read back what we stored, so this can’t start. Choose “Something isn’t right”, then <a href="/support?topic=passcode">contact us</a>.</p>}
    </section>
    <p className="note">After this, stopping early means asking and waiting 72 hours.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" style={{ textTransform: 'uppercase' }} disabled={on.length < mine.length || !device.held || busy} onClick={async () => { if ((await op('activate', { confirmed: true }))?.ok) { forgetSites(device.id); top() } }}>{busy ? 'Activating…' : 'Activate lockdown'}</button>{wrong}</div>
  </>
}

export function Running({ device, now, ops, mail }: { device: Device; now: string; ops: Ops; mail?: boolean }) {
  return <>
    <div className="stack tight"><p className="soft">{device.name}</p><h1>Your lockdown is active</h1></div>
    <Remaining until={device.unlockAt!} now={now} />
    {device.emergency && <StopEarly device={device} ops={ops} mail={mail} />}
    <dl className="facts">
      <dt>Ends</dt><dd><When at={device.unlockAt!} /></dd>
      <dt>Started</dt><dd><When at={device.startedAt!} /></dd>
      <dt>Blocked</dt><dd>{listOf(device.restrictions)}</dd>
      {device.restrictions.web && <><dt>Hours</dt><dd>{device.restrictions.schedule || device.restrictions.limits ? 'Websites are blocked 24 hours a day' : '24 hours a day, every day'}</dd></>}
    </dl>
    <p className="soft small">We can’t see your {kindName[device.kind]}, so check now and then that the block still works.</p>
    <div>
      {!device.emergency && <StopEarly device={device} ops={ops} mail={mail} />}
      {device.sealedUntil && <details><summary>Download the sealed file again</summary><div className="stack tight"><p>It holds your passcode and the second account’s password. Nobody can open it before <b><When at={device.sealedUntil} day /></b>. It relies on a public time service called drand.</p><div><a className="btn alt" href={`/api/devices/${device.id}/sealed`} download>Download the sealed file</a></div></div></details>}
    </div>
  </>
}
