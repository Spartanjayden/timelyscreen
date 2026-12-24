'use client'
import { useEffect, useState } from 'react'
import { accountPassword } from '@/lib/actions'
import { clearDraft, loadDraft } from '@/lib/assess'
import { dayCount } from '@/lib/format'
import { checkPath, temporary } from '@/lib/guide'
import { kindName, type Device, type Os, type Restrictions } from '@/lib/types'
import { DayPicker, forgetSites, Limits, loadSites, problemWith, saveSites, SiteList, Version } from './choices'
import { closedFor, listOf } from './describe'
import { StopEarly } from './emergency'
import { SecondAccountNote } from './new-device'
import { PasscodeSetup } from './passcode'
import { SaveSpare } from './spare'
import { Problem, Track } from './ui'
import { useOp } from './use-op'
import { Remaining, When } from './when'

type Ops = ReturnType<typeof useOp>
const recommended: Restrictions = { web: true, install: true, account: true }
const top = () => window.scrollTo({ top: 0, behavior: 'instant' })

/** What to block, for how long, and what they are agreeing to. */
export function LockdownChoices({ device, maxDays, open, first, onDone }: { device: Device; maxDays: number; open: string[]; first: boolean; onDone: () => void }) {
  const { op, busy, error, setError } = useOp(device.id)
  const fresh = device.status === 'draft' && !Object.keys(device.restrictions).length
  const max = first ? Math.min(7, maxDays || 1) : maxDays || 1
  const [page, setPage] = useState(0)
  const [r, setR] = useState<Restrictions>(fresh ? recommended : { ...device.restrictions, account: true })
  const [os, setOs] = useState<Os>(device.os)
  const [days, setDays] = useState(Math.min(device.days ?? 7, max))
  const [asked, setAsked] = useState(0)
  const [terms, setTerms] = useState(false)
  useEffect(() => {
    const d = fresh ? loadDraft() : null
    if (!d) return
    setR({ ...d.restrictions, account: true }); setDays(Math.min(d.days, max)); setAsked(d.days)
    if (d.restrictions.sites && !loadSites(device.id).length) saveSites(device.id, d.sites)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const name = kindName[device.kind], closed = !open.includes(`${device.kind}:${os}`)
  const go = (n: number) => { setError(''); setPage(n); top(); setTimeout(() => document.querySelector('h1')?.focus(), 0) }
  function next() {
    const p = page === 0 && (closed ? closedFor(name, os) : problemWith(r))
    if (p) return setError(p)
    go(page + 1)
  }
  async function save() {
    const x = await op('configure', { days, restrictions: r, terms, os, rules: '3' })
    if (!x?.ok) return
    if (!r.sites) forgetSites(device.id)
    clearDraft(); onDone(); top()
  }
  return <div className="narrow setup stack">
    <Track at={0} />
    {page === 0 && <>
      <h1 tabIndex={-1}>What do you want to block on {device.name}?</h1>
      <p className="soft">{asked ? 'We filled in the setup you built.' : 'We’ve ticked what most lockdowns need.'} Change anything you like. Your {name} does the blocking, with Apple’s own Screen Time.</p>
      <Limits r={r} locked name={name} onChange={(v) => { setError(''); setR(v) }} sites={<SiteList id={device.id} />} />
      <Version kind={device.kind} os={os} onChange={(v) => { setError(''); setOs(v) }} />
      {closed && <p className="note warn" role="status"><b>Not available yet.</b> {closedFor(name, os)}</p>}
    </>}
    {page === 1 && <>
      <h1 tabIndex={-1}>How long should it last?</h1>
      <p className="soft">We hold your passcode for this long. You can’t shorten it once it starts.</p>
      <DayPicker days={days} max={max} onChange={setDays} />
      {first ? <p className="note small">Your first lockdown can be up to {dayCount(max)}{asked > max && `, so yours is ${dayCount(days)} instead of ${dayCount(asked)}`}. It’s a chance to find anything you blocked by mistake. After one full run, choose any length.</p>
        : maxDays < 365 && <p className="small soft">Your plan covers up to {maxDays} days at a time.</p>}
    </>}
    {page === 2 && <>
      <h1 tabIndex={-1}>Check your lockdown</h1>
      <dl className="facts">
        <dt>Device</dt><dd>{device.name}</dd>
        <dt>Blocked</dt><dd>{listOf(r)}</dd>
        <dt>Length</dt><dd>{dayCount(days)}, starting when you activate it</dd>
      </dl>
      <SecondAccountNote />
      <div className="note stack tight">
        <p><b>What you’re agreeing to</b></p>
        <ul>
          <li>We store your passcode and the second account’s password, both encrypted. You get them back on your date.</li>
          <li>There’s one way to stop early: ask, wait three days, then open it within 12 hours. You can cancel at any time.</li>
          <li>If something is wrong, such as safety, health or a fault, tell us in the same request. A person can open it sooner.</li>
          <li>Until you activate it, you can stop or start over at once.</li>
          <li>This is hard to undo, not impossible. You could remember the code, reset the second account with Apple, erase the {name} or use another device.</li>
        </ul>
      </div>
      <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><span>This is my own device, I manage it, and I agree to this lockdown and the <a href="/terms" target="_blank">terms</a>.</span></label>
    </>}
    <Problem>{error}</Problem>
    <div className="actions">
      {page < 2 ? <button className="btn" disabled={page === 0 && closed} onClick={next}>Continue</button>
        : <button className="btn" disabled={!terms || busy} onClick={save}>{busy ? 'Saving…' : 'Start setting up'}</button>}
      {page > 0 ? <button className="link" onClick={() => go(page - 1)}>Back</button> : <a className="link" href="/dashboard">Finish later</a>}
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
      {copy && <button className="link" onClick={async () => { try { await navigator.clipboard.writeText(shown); setSaid('Copied. Copy something else when you’re done.') } catch { setSaid('Your browser did not allow copying. Type it instead.') } }}>Copy</button>}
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
    [change ? 'The account now uses the new password' : 'The account exists, with this password', 'Apple shows its page when you’re signed in.'],
    ['I wrote its email address on paper', 'We don’t ask for it, so we can’t look it up for you.'],
    ['I didn’t save the password', 'Not in a browser, an app or a photo. Saving it would undo the point.'],
  ]
  return <div className="narrow setup stack">
    <Track at={1} />
    <h1>{change ? 'Use your second Apple Account again' : 'Create your second Apple Account'}</h1>
    <p>Your {name} asks which Apple Account can reset the passcode. You’ll use this one, and nothing else ever uses it. We keep its password until your date.</p>
    <section className="stack tight"><h2>1. Get the password</h2>
      <p>We made this one for you. You’ll see it once more, near the end of setup, and then not until your date.</p>
      <Password copy id={device.id} ops={ops} onShown={(e) => { setSeen(true); setEarlier(e) }} />
    </section>
    <section className="stack tight"><h2>{change ? '2. Change it with Apple' : '2. Create the account'}</h2>
      {change ? <>
        <ol>
          <li>Go to <a href="https://account.apple.com" target="_blank" rel="noreferrer">account.apple.com</a>, and sign in to the second account you made last time.</li>
          <li>Its password was <b className="nums" translate="no">{earlier[0]}</b>.</li>
          <li>Open Sign-In and Security, then Password, and change it to the new one above.</li>
        </ol>
        <div><button className="link" onClick={() => setAgain(true)}>I’d rather create a new account</button></div>
      </> : <ol>
        <li>Go to <a href="https://account.apple.com" target="_blank" rel="noreferrer">account.apple.com</a>, on another screen if you can, and choose Create Your Apple Account.</li>
        <li>Use your real name and birthday. Apple may ask for them if you ever need to recover the account.</li>
        <li>Enter an email address that isn’t an Apple Account yet.</li>
        <li>Enter the password above, then finish Apple’s steps. No payment method is needed.</li>
      </ol>}
      <p className="note"><b>If anything offers to save the password, say no.</b> Never sign in to this account on your {name}. Your everyday account stays as it is.</p>
    </section>
    <div className="options">{checks.map(([t, d], i) => <label className="option" key={i}><input type="checkbox" disabled={!seen} checked={on.includes(i)} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} /><span><b>{t}</b><small>{d}</small></span></label>)}</div>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={on.length < checks.length || busy} onClick={async () => { if ((await op('account_ready', { confirmed: true }))?.ok) top() }}>{busy ? 'Saving…' : 'Continue'}</button><button className="link" onClick={onEdit}>Back</button></div>
    <div>
      <details><summary>What do you keep, exactly?</summary><p>The password we made, encrypted, next to your passcode. We don’t keep the account’s email address, and we never ask for your everyday Apple password. If anyone does, don’t give it to them.</p></details>
      <details><summary>I already made one for another device</summary><p>Each device needs its own. You get this password back on this device’s date, so sharing one account would open the other lockdown too.</p></details>
      <details><summary>Apple won’t let me create it</summary><p>Apple limits how many accounts a person or phone number can have, and doesn’t say how many. Try again tomorrow, or <a href="/support?topic=setup" target="_blank">write to us</a>. Nothing is locked, so you can stop here.</p></details>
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
  const wrong = <button className="link" disabled={busy} onClick={() => op('interrupted')}>Something is not right</button>

  if (checking === 'play') return <PasscodeSetup check device={device} ops={ops} onLive={() => {}} onHeard={() => { setChecking('ask'); refresh() }} practiced />
  if (checking === 'ask') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Did the page open?</h1>
    <p>If the keypad closed and you saw {checkPath(device.kind).at(-1)}, we hold the right passcode.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={busy} onClick={async () => { if ((await op('proved'))?.ok) setChecking(null) }}>Yes, it opened</button><button className="btn alt" onClick={() => setChecking('play')}>I lost my place</button></div>
    <details><summary>It said the passcode was wrong</summary><div className="stack tight"><p>Try once more, in case of a missed tap. If it’s refused again, stop here. We’ll show you the passcode, so you can take it off and start over. Nothing has started.</p><div>{wrong}</div></div></details>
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
      <details><summary>My {name} isn’t asking for an account</summary><p>It asks only right after the passcode changes. Choose “Something is not right”, and we’ll set a new passcode so that it asks again. Your second account stays the same.</p></details>
      <details><summary>It refuses the password</summary><p>Look for a capital D at the start, and the dashes. If it’s still refused, check at account.apple.com that the account uses this password.</p></details>
      <details><summary>My {name} said the passcodes did not match</summary><p>Then {temporary} is still the passcode. Cancel the keypad, choose “Something is not right”, and we’ll start again with a new one.</p></details>
    </div>
  </>
  if (step === 'check') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Check the lock</h1>
    <p>The voice guides you once more, this time to open what you just locked. It’s the only way to be sure that the passcode we hold is the one on your {name}.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" onClick={() => setChecking('play')}>Check the lock</button>{wrong}</div>
    <div><button className="link" onClick={() => setAdded(false)}>Back to the second account</button></div>
  </>
  if (step === 'spare') return <>
    <Track at={3} />
    <h1 tabIndex={-1}>Save your spare</h1>
    <p role="status"><b>Checked. The lock opened.</b></p>
    <p>This sealed file holds your passcode and the second account’s password, in case we ever disappear. {device.sealedUntil && <>Nobody can open it before <b><When at={device.sealedUntil} day /></b>, including us.</>} Keep it somewhere other than this {name}.</p>
    {device.sealedUntil ? <SaveSpare device={device} done={refresh} /> : <div className="stack tight"><p className="note warn">We could not make the file. Check the lock again to make a new one.</p><div><button className="btn alt" onClick={() => setChecking('play')}>Check the lock again</button></div></div>}
    <Problem>{error}</Problem>
    <div>{wrong}</div>
  </>

  const mine = [
    ...(r.web ? [['A blocked website stays blocked', 'Open example.org in Safari. It should say the website is restricted.']] : []),
    ...(r.install ? [['New apps are blocked', 'The App Store is gone, or won’t install anything.']] : []),
    ...(device.os === '26' && (r.limits || r.schedule) ? [['Blocking is on for my limits', `Look in ${[r.limits && 'App Limits (Block at End of Limit)', r.schedule && 'Downtime (Block at Downtime)'].filter(Boolean).join(' and ')}.`]] : []),
    ['Screen Time asks for a passcode', `Try to change a restriction. ${temporary} no longer works. Press Cancel.`],
    ['My second account is set for recovery', `You entered it after the voice finished. Your everyday account is still signed in, and Find My is on.`],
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
    <p>Nothing has started yet. Tick each one after you’ve tried it on your {name}. We can’t see it, so only you can check these.</p>
    <section className="stack tight"><h2>You check</h2>
      <div className="options">{mine.map(([t, d], i) => <label className="option" key={t}><input type="checkbox" checked={on.includes(i)} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} /><span><b>{t}</b><small>{d}</small></span></label>)}</div>
    </section>
    <section className="stack tight"><h2>We checked</h2>
      <ul>{ours.map(([t, ok]) => <li key={t}>{t}. <b>{ok ? 'Yes' : 'No'}</b></li>)}<li>If you activate it now, it ends on <b>{ends && <When at={ends} />}</b></li></ul>
      {!device.held && <p className="note bad">We could not read back what we hold, so this can’t start. Choose “Something is not right”, and <a href="/support?topic=passcode">write to us</a>.</p>}
    </section>
    <p className="note">After this, the only way to stop early is to ask and wait three days.</p>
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
    </dl>
    <p className="soft small">This is what you told us you set up. We can’t see your {kindName[device.kind]}, so check now and then that your limits still work.</p>
    <div>
      {!device.emergency && <StopEarly device={device} ops={ops} mail={mail} />}
      {device.sealedUntil && <details><summary>Download the sealed file again</summary><div className="stack tight"><p>It holds your passcode and the second account’s password. Nobody can open it before <b><When at={device.sealedUntil} day /></b>. It relies on a public time service called drand still running then.</p><div><a className="btn alt" href={`/api/devices/${device.id}/sealed`} download>Download the sealed file</a></div></div></details>}
    </div>
  </>
}
