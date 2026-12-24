'use client'
import { useEffect, useState } from 'react'
import { revealCode } from '@/lib/actions'
import { dayCount } from '@/lib/format'
import { nextMilestone } from '@/lib/history'
import { checkPath, passcodePath } from '@/lib/guide'
import { kindName, osName, type Account, type Code as Codes, type Device } from '@/lib/types'
import { Calendar } from './calendar'
import { Choices, DayPicker, forgetSites } from './choices'
import { listOf, recoveries } from './describe'
import { Emergency } from './emergency'
import { GuideRunner } from './guide-runner'
import { JoinPassword } from './split-password'
import { PasscodeSetup } from './passcode'
import { Crumbs, DeviceScreen, Problem, Track } from './ui'
import { useOp } from './use-op'
import { Remaining, When } from './when'

type Props = { device: Device; account: Account; now: string; practiced?: boolean; strict?: string[]; strictFirst?: boolean; mail?: boolean }
type Ops = ReturnType<typeof useOp>

export function DeviceView({ device, account, now, practiced = false, strict, strictFirst, mail }: Props) {
  const ops = useOp(device.id)
  const [live, setLive] = useState(false)
  const [edit, setEdit] = useState(false)
  const s = device.status
  // While instructions play, nothing may replace this screen.
  if (live || s === 'ready_for_passcode' && !edit) return <><PasscodeSetup device={device} ops={ops} onLive={setLive} practiced={practiced} />{!live && <div className="narrow" style={{ marginTop: 28 }}><button className="link" onClick={() => setEdit(true)}>Go back to my choices</button></div>}</>
  if (s === 'draft' || edit) return account.entitled ? <Choices device={device} maxDays={account.maxDays} strict={strict} strictFirst={strictFirst} onDone={() => setEdit(false)} /> : <NoPlan />
  if (s === 'configuring') return <GuideRunner device={device} onEdit={() => setEdit(true)} />
  return (
    <div className="narrow stack">
      {(s === 'passcode_issued' || s === 'recovery_required') && <Recover device={device} ops={ops} />}
      {s === 'awaiting_confirmation' && <Confirm device={device} ops={ops} />}
      {(s === 'active' || s === 'extended') && <Locked device={device} now={now} ops={ops} mail={mail} />}
      {s === 'expired' && <Ended device={device} account={account} ops={ops} />}
      {s === 'revealed' && <Revealed device={device} ops={ops} />}
      {s === 'completed' && <Completed device={device} ops={ops} />}
      <Settings device={device} ops={ops} />
    </div>
  )
}
const NoPlan = () => (
  <div className="narrow stack">
    <h1>Your plan has ended</h1>
    <p>You need a plan to start a new commitment. Any passcode we already hold stays available on its own date, with or without a plan.</p>
    <div className="actions"><a className="btn" href="/pricing">See plans</a><a className="link" href="/dashboard">Back to devices</a></div>
  </div>
)

function Recover({ device, ops: { op, busy, error } }: { device: Device; ops: Ops }) {
  const [answer, setAnswer] = useState('')
  const name = kindName[device.kind]
  const path = passcodePath(device)
  async function go() {
    if (device.status === 'passcode_issued' && !(await op('interrupted', {}, false))?.ok) return
    await op('resolve', { answer })
  }
  const item = (v: string, title: string, note: string) => <label className="option"><input type="radio" name="answer" checked={answer === v} onChange={() => setAnswer(v)} /><span><b>{title}</b><small>{note}</small></span></label>
  return <>
    <Track at={2} />
    <h1>Let’s see where your {name} got to</h1>
    <p>The instructions stopped before we knew the result. We still have the passcode, so you cannot be locked out. If they are playing in another tab, go back to that tab.</p>
    <p>On your {name}, open:</p>
    <Crumbs path={path.slice(0, -1)} />
    <fieldset><legend>What do you see there?</legend><div className="options">
      {item('not_set', `“${path.at(-1)}”, or an unfinished keypad`, `No passcode is set. Cancel any open keypad, and we will start again with a new code.`)}
      {item('set', '“Change Screen Time Passcode”', 'Your device accepted the passcode. We will carry on from there.')}
      {item('show', 'I am not sure, or I want to stop', 'We will show you the passcode now, so that you can remove it. No commitment has started.')}
    </div></fieldset>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={!answer || busy} onClick={go}>{busy ? 'One moment…' : answer === 'show' ? 'Show my passcode' : 'Continue'}</button></div>
  </>
}

function Confirm({ device, ops: { op, busy, error, ...rest } }: { device: Device; ops: Ops }) {
  const name = kindName[device.kind], r = device.restrictions, strict = device.recovery === 'skip'
  const root = passcodePath(device).slice(0, -1)
  const checks = [
    device.recovery === 'partner'
      ? ['Passcode recovery is set by someone I trust', `When your ${name} asks for an Apple Account, hand it over. They type their own account and password, and you look away. Do not skip this.`]
      : strict
      ? ['I tapped Cancel, then Skip, when it asked for an Apple Account', `Don’t type an Apple Account there. Your ${name} warns you about this, and that’s expected. You stay signed in to iCloud as usual.`]
      : ['Passcode recovery is set with my Apple Account', `When your ${name} asks for an Apple Account, sign in with your own. This is your way back in if anything ever goes wrong. Do not skip it.`],
    [`My ${name} now asks for a passcode`, `Leave Screen Time, go back in and try to change a restriction. A keypad should appear. Press Cancel.`],
    ...(strict ? [[`I’m still signed in on this ${name}`, 'Your name is at the top of Settings, and Find My is still on.']] : []),
    ...(device.os === '26' && (r.limits || r.schedule) ? [['Blocking is on for my limits', `Open ${[r.limits && 'App Limits (Block at End of Limit)', r.schedule && 'Downtime (Block at Downtime)'].filter(Boolean).join(' and ')}, and check that the switch is on. If it is off, choose “Something is not right” below.`]] : []),
  ]
  const [on, setOn] = useState<number[]>([])
  const [checking, setChecking] = useState<'play' | 'ask' | null>(null)
  const [sure, setSure] = useState(false)
  async function start() {
    const x = await op('activate', { confirmed: true })
    if (x?.ok) { forgetSites(device.id); window.scrollTo({ top: 0, behavior: 'instant' }) }
  }
  if (checking === 'play') return <PasscodeSetup check device={device} ops={{ op, busy, error, ...rest }} onLive={() => {}} onHeard={() => { setChecking('ask'); rest.router.refresh() }} practiced />
  const wrong = <button className="link" disabled={busy} onClick={() => op('interrupted')}>Something is not right</button>
  if (checking === 'ask') return <>
    <Track at={3} />
    <h1>Did the page open?</h1>
    <p>If the keypad closed and you saw {checkPath(device.kind).at(-1)}, we hold the right passcode.</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={busy} onClick={async () => { if ((await op('proved'))?.ok) setChecking(null) }}>Yes, it opened</button><button className="btn alt" onClick={() => setChecking('play')}>I lost my place</button></div>
    <details><summary>It said the passcode was wrong</summary><div className="stack tight"><p>Try once more, in case of a missed tap. If it’s refused again, stop here. We will show you the passcode, so you can take it off and start over. No commitment has started.</p><div>{wrong}</div></div></details>
  </>
  const ready = on.length === checks.length && (!strict || !!device.provedAt && !!device.spareSaved && sure)
  return <>
    <Track at={3} />
    <h1>Last checks on your {name}</h1>
    <p>Nothing has started yet. Tick each one as you finish it.</p>
    <div className="options">{checks.map(([t, d], i) => <label className="option" key={t}><input type="checkbox" checked={on.includes(i)} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} /><span><b>{t}</b><small>{d}</small></span></label>)}</div>
    {strict && <>
      <section className="stack tight"><h2>Check the lock</h2>
        <p>The voice guides you once more, this time to open what you locked. It’s the only way to be sure that the passcode we hold is the one on your {name}. Without it, a mistake could mean erasing your {name}.</p>
        {device.provedAt ? <p role="status"><b>Checked. The lock opened.</b></p> : <div><button className="btn alt" disabled={on.length < checks.length} onClick={() => setChecking('play')}>Check the lock</button></div>}
      </section>
      {device.provedAt && <section className="stack tight"><h2>Save your spare</h2>
        <p>In Strict, we hold the only copy of your passcode. This sealed file holds it too, in case we ever disappear. {device.sealedUntil ? <>Nobody can open it before <b><When at={device.sealedUntil} day /></b>, including us.</> : ''} Keep it somewhere other than this {name}.</p>
        {device.sealedUntil ? <SaveSpare device={device} done={() => rest.router.refresh()} /> : <div className="stack tight"><p className="note warn">We could not make the file. Check the lock again to make a new one.</p><div><button className="btn alt" onClick={() => setChecking('play')}>Check the lock again</button></div></div>}
      </section>}
      {device.spareSaved && <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I understand that nobody can reset this passcode for me. If I change my mind, I wait three days. If the passcode is ever lost, the way back is to erase this {name}.</span></label>}
    </>}
    <p className="note">Your {dayCount(device.days ?? 0)} begin when you press start. After that, {device.rules === 2 ? 'you have an hour to undo a setup mistake. Then we won’t show the passcode early unless you wait for it.' : 'we will not show the passcode until they are over.'}</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={!ready || busy} onClick={start}>{busy ? 'Starting…' : `Start my ${dayCount(device.days ?? 0)}`}</button>{wrong}</div>
    <details><summary>My {name} said the passcodes did not match</summary><p>That means that no passcode was set. Cancel the keypad, choose “Something is not right” above, and we will start again with a new code.</p></details>
  </>
}

function SaveSpare({ device, done }: { device: Device; done: () => void }) {
  // The server notes the download. Look again shortly after, so that the page never claims it first.
  const [asked, setAsked] = useState(false)
  useEffect(() => {
    if (!asked || device.spareSaved) return
    const t = setInterval(done, 1500), stop = setTimeout(() => clearInterval(t), 20000)
    return () => { clearInterval(t); clearTimeout(stop) }
  }, [asked, device.spareSaved, done])
  return <div className="actions"><a className="btn alt" href={`/api/devices/${device.id}/sealed`} download onClick={() => setAsked(true)}>{device.spareSaved ? 'Download it again' : 'Download the sealed file'}</a>{device.spareSaved && <span role="status"><b>Downloaded.</b> Check that you can find it.</span>}</div>
}

const day = 864e5
function Locked({ device, now, ops, mail }: { device: Device; now: string; ops: Ops; mail?: boolean }) {
  const name = kindName[device.kind], t = Date.parse(now), started = Date.parse(device.startedAt!)
  const next = nextMilestone(device.startedAt!, device.unlockAt!, t)
  return <>
    <div className="stack tight"><p className="soft">{device.name}</p><h1>Your commitment is running</h1></div>
    <Remaining until={device.unlockAt!} now={now} />
    {device.emergency && <Emergency device={device} ops={ops} mail={mail} />}
    <div className="stack tight"><Calendar from={device.startedAt!} to={device.unlockAt!} now={now} /><p className="small soft">Days committed. This counts time, not what happened in it.</p></div>
    {t - started < 3 * day && <section className="stack tight"><h2>What’s next</h2><ol>
      <li><a href="/guides/first-days">Read what the first few days are like</a>, while it’s quiet.</li>
      <li>Try one of the sites you blocked, once, to be sure that it is.</li>
      <li>Think of the next screen you’d reach for. <a href="/devices/new">Set that one up too</a>, or put it in another room.</li>
    </ol></section>}
    <dl className="facts">
      <dt>Passcode available</dt><dd><When at={device.unlockAt!} /></dd>
      <dt>Started</dt><dd><When at={device.startedAt!} /></dd>
      {next && <><dt>Next milestone</dt><dd>{dayCount(next.days)}, on <When at={next.at} day /></dd></>}
      {listOf(device.restrictions) && <><dt>You chose to restrict</dt><dd>{listOf(device.restrictions)}</dd></>}
      <dt>Mode</dt><dd>{recoveries[device.recovery ?? 'own'].name}<br /><span className="soft">{recoveries[device.recovery ?? 'own'].strength}</span></dd>
    </dl>
    <p className="soft small">This is what you told us you set up. We cannot see your {name}, so check now and then that your limits still work.</p>
    <div>
      <details><summary>Tempted to undo it?</summary><div className="stack tight"><p>Put the {name} in another room and give it ten minutes. The pull to check it usually fades faster than you’d think.</p><p>One long night doesn’t cancel your commitment, and there is nothing to reset here. The date stays the date.</p><p>If you’d like more than a limit can give, <a href="/guides/more-help">talking to someone helps</a>.</p></div></details>
      <details><summary>What happens at the end?</summary><p>You choose: extend it, or get the passcode. {mail && 'We’ll email you when it’s time. '}Your limits stay on until you turn them off. If your plan ends first, you can still get the passcode here.</p></details>
      {device.sealedUntil && <details><summary>What if you disappear?</summary><div className="stack tight"><p>We keep your passcode encrypted. If we ever vanished, you could still get it: this file holds it too, sealed until <b><When at={device.sealedUntil} day /></b>. Nobody can open it sooner, including us.</p><p>It relies on a public time service called drand still running then. If you extend, this file still opens on that date, so skip it if you’d rather not have it around.</p><div><a className="btn alt" href={`/api/devices/${device.id}/sealed`} download>Download the sealed file</a></div></div></details>}
      {!device.emergency && <Emergency device={device} ops={ops} mail={mail} />}
    </div>
  </>
}

function Ended({ device, account, ops: { op, run, busy, error, router } }: { device: Device; account: Account; ops: Ops }) {
  const [extend, setExtend] = useState(false)
  const [days, setDays] = useState(Math.min(device.days ?? 7, account.maxDays || 1))
  if (extend) return <>
    <h1>How much longer?</h1>
    <DayPicker days={days} max={account.maxDays} onChange={setDays} verb="extend" />
    <p>Your passcode stays the same, so there is nothing to change on your {kindName[device.kind]}. The new time starts now.{device.sealedUntil && <> If you saved the sealed file, it still opens on <When at={device.sealedUntil} day />.</>}</p>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={busy} onClick={() => op('extend', { days })}>{busy ? 'Saving…' : `Extend by ${dayCount(days)}`}</button><button className="link" onClick={() => setExtend(false)}>Back</button></div>
  </>
  return <>
    <div className="stack tight"><p className="soft">{device.name}</p><h1>Your commitment is complete</h1></div>
    <p>It ended on <b><When at={device.unlockAt!} /></b>. Your limits are still on. What would you like to do now?</p>
    <div className="stack">
      <div className="stack tight"><h2>Keep going</h2><p className="soft">Extend with the same passcode. There is nothing to set up again.</p>
        {account.entitled ? <div><button className="btn" onClick={() => setExtend(true)}>Extend my commitment</button></div> : <p className="note">Your plan has ended. <a href="/pricing">Choose a plan</a> to extend. You do not need one to get your passcode.</p>}</div>
      <div className="stack tight"><h2>Get my passcode</h2><p className="soft">Use it to change or remove your limits. Once you have seen it, this commitment is over and cannot be extended.</p>
        <Problem>{error}</Problem>
        <div><button className="btn alt" disabled={busy} onClick={() => run(async () => revealCode(device.id), false).then((r) => r?.ok && router.refresh())}>{busy ? 'One moment…' : 'Get my passcode'}</button></div></div>
    </div>
  </>
}

function Code({ device, ops: { run, busy, error } }: { device: Device; ops: Ops }) {
  const [code, setCode] = useState<Codes | null>(null)
  if (!code) return <div className="stack tight"><Problem>{error}</Problem><div><button className="btn" disabled={busy} onClick={async () => { const r = await run(() => revealCode(device.id), false); if (r?.ok) setCode(r.data) }}>{busy ? 'One moment…' : 'Show the passcode'}</button></div></div>
  return <div className="stack tight">
    <p className="code nums" aria-label={'Passcode ' + code.code.split('').join(' ')} data-testid="code">{code.code}</p>
    <div><button className="link" onClick={() => setCode(null)}>Hide it</button></div>
    {code.earlier.length > 0 && <details><summary>It does not work</summary><p>During setup you started again {code.earlier.length === 1 ? 'once' : `${code.earlier.length} times`}. Your device may have kept an earlier code. Try {code.earlier.length === 1 ? 'this one' : 'these, newest first'}: <b className="nums">{code.earlier.join(', ')}</b>.</p></details>}
    {code.share && <JoinPassword ours={code.share} />}
  </div>
}

function Revealed({ device, ops }: { device: Device; ops: Ops }) {
  const { op, busy } = ops
  const name = kindName[device.kind], path = passcodePath(device).slice(0, -1)
  const [off, setOff] = useState(false)
  return <>
    <div className="stack tight"><p className="soft">{device.name}</p><h1>Your Screen Time passcode</h1></div>
    {!device.startedAt && <p>No commitment has started. Use this code to remove the passcode from your {name}.</p>}
    <Code device={device} ops={ops} />
    <h2>Turn the passcode off</h2>
    <Crumbs path={path} />
    <ol><li>Tap Change Screen Time Passcode.</li><li>Tap Turn Off Screen Time Passcode.</li><li>Enter the code above.</li></ol>
    <DeviceScreen kind={device.kind} screen={{ title: 'Change passcode', rows: [{ label: 'Change Screen Time Passcode', link: true }, { label: 'Turn Off Screen Time Passcode', link: true, tap: true }, { label: 'Cancel', link: true }] }} />
    <p className="soft">Turning it off leaves your limits in place, but anyone can change them. Adjust or remove them in Screen Time as you like. If the code is refused several times, wait for as long as your {name} asks before you try again.</p>
    <label className="check"><input type="checkbox" checked={off} onChange={(e) => setOff(e.target.checked)} /><span>The passcode is off on my {name}.</span></label>
    <div className="actions"><button className="btn" disabled={!off || busy} onClick={() => op('complete', { confirmed: true })}>Finish</button></div>
  </>
}

function Completed({ device, ops }: { device: Device; ops: Ops }) {
  const { op, busy } = ops
  const [sure, setSure] = useState(false)
  return <>
    <div className="stack tight"><p className="soft">{device.name}</p><h1>All finished</h1></div>
    <p>You can start again whenever you like, with new choices and a new passcode.</p>
    {device.hasCode && device.purgeAfter && <>
      <p>We keep the old passcode until <b><When at={device.purgeAfter} day /></b>, in case you still need it. Then it is deleted.</p>
      <details><summary>I still need the old passcode</summary><Code device={device} ops={ops} /></details>
      <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I no longer need the old passcode. Delete it when I start again.</span></label>
    </>}
    <div className="actions"><button className="btn" disabled={busy || (device.hasCode && !sure)} onClick={() => op('restart')}>Start a new commitment</button><a className="link" href="/dashboard">Back to devices</a></div>
  </>
}

/** Name and removal. Removal is refused while a passcode could still be on the device. */
export function Settings({ device, ops }: { device: Device; ops: Ops }) {
  const { op, busy, error, router } = ops
  const [name, setName] = useState(device.name)
  const [saved, setSaved] = useState(false)
  const [sure, setSure] = useState(false)
  const removable = ['draft', 'configuring', 'ready_for_passcode', 'completed'].includes(device.status)
  const codes = device.hasCode || device.earlierCodes > 0
  return (
    <details><summary>Device settings</summary><div className="stack">
      <p className="soft">{kindName[device.kind]}, {osName(device.kind, device.os)}</p>
      <form className="stack tight" onSubmit={async (e) => { e.preventDefault(); setSaved(!!(await op('rename', { name }))?.ok) }}>
        <label className="field">Name<input value={name} maxLength={48} required onChange={(e) => { setName(e.target.value); setSaved(false) }} /></label>
        <div className="actions"><button className="btn alt small" disabled={busy || !name.trim() || name === device.name}>Save name</button>{saved && <span role="status">Saved.</span>}</div>
      </form>
      {removable ? <div className="stack tight">
        <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>{codes ? 'This device has no Screen Time passcode from us, and I no longer need its old code.' : 'Remove this device from my account.'}</span></label>
        <div><button className="btn danger small" disabled={!sure || busy} onClick={async () => { const r = await op('remove', { confirmed: true }, false); if (r?.ok) router.push('/dashboard') }}>Remove device</button></div>
      </div> : <p className="soft">You can remove this device after its commitment ends and its passcode is off. Until then, we need to keep the passcode safe for you.</p>}
      <Problem>{error}</Problem>
    </div></details>
  )
}
