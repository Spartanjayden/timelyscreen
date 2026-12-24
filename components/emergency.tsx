'use client'
import { useState } from 'react'
import { revealCode } from '@/lib/actions'
import type { Device } from '@/lib/types'
import { Problem } from './ui'
import type { useOp } from './use-op'
import { When } from './when'

type Ops = ReturnType<typeof useOp>
const reasons = [['safety', 'Someone’s safety'], ['health', 'Health or care'], ['work', 'Work or travel']]

export function Emergency({ device, ops, mail }: { device: Device; ops: Ops; mail?: boolean }) {
  const { op, run, busy, error, router } = ops
  const [sure, setSure] = useState(false)
  const e = device.emergency, mind = e?.kind === 'mind'
  const cancel = <button className="btn alt" disabled={busy} onClick={() => op('emergency_cancel')}>{mind ? 'Cancel and keep going' : 'Cancel the request'}</button>
  if (e?.stage === 'confirm') return <section className="note stack tight"><h2>Check your email</h2><p>We sent you a link to make sure this is you. {device.exits?.helpOpensAlone === false ? 'A person looks at your request once you open it.' : 'The 24 hour wait begins when you open it.'} The link lasts an hour.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  if (e?.stage === 'review') return <section className="note stack tight"><h2>A person is looking at your request</h2><p>You’ve asked before in this commitment, so this one doesn’t open by itself. {mail ? 'We’ll reply by email.' : <>Our reply appears on your <a href="/support">help page</a>.</>} If someone is in danger, call your local emergency number.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  if (e?.stage === 'waiting') return mind
    ? <section className="note stack tight"><h2>You asked to stop early</h2><p>You can open the passcode from <b><When at={e.releaseAt!} /></b>, for 12 hours. If you do nothing, your commitment simply carries on.</p><p className="small soft">If you cancel, or let it pass, you can ask again three days later.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
    : <section className="note stack tight"><h2>Your emergency request is waiting</h2><p>You can open the passcode from <b><When at={e.releaseAt!} /></b>, for two days after that. If things have settled, cancel it and carry on. Nothing is lost.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  if (e?.stage === 'open') return <section className="note warn stack tight"><h2>You can open your passcode</h2><p>This ends the commitment now. The offer closes on <b><When at={e.closesAt!} /></b>, and the commitment simply carries on.</p>
    <label className="check"><input type="checkbox" checked={sure} onChange={(x) => setSure(x.target.checked)} /><span>{mind ? 'I’ve thought about it, and I want to end this commitment.' : 'I still need it, and I want to end this commitment.'}</span></label>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={!sure || busy} onClick={() => run(() => revealCode(device.id), false).then((r) => r?.ok && router.refresh())}>{busy ? 'One moment…' : 'End it and open my passcode'}</button>{cancel}</div></section>
  // Commitments agreed under the first terms have one route, with a 24 hour wait.
  if (!device.exits) return <details id="emergency"><summary>I need to get in before my date</summary><Help device={device} ops={ops} mail={mail} /></details>
  const x = device.exits
  return <section id="emergency"><Problem>{error}</Problem>
    {x.fixUntil && <details><summary>I set something up wrong</summary><div className="stack tight">
      <p>For the first hour, until <b><When at={x.fixUntil} /></b>, you can undo the setup straight away. You get the passcode, take it off, and start again.</p>
      <label className="check"><input type="checkbox" checked={sure} onChange={(v) => setSure(v.target.checked)} /><span>I want to end this commitment and fix my setup.</span></label>
      <div><button className="btn alt" disabled={!sure || busy} onClick={() => op('setup_wrong')}>{busy ? 'One moment…' : 'Undo my setup'}</button></div>
    </div></details>}
    <details><summary>I’ve changed my mind</summary><div className="stack tight">
      {x.endsFirst ? <p>Your date comes before the three day wait would be over. You’re nearly there.</p>
        : x.mindFrom ? <p>You asked not long ago. You can ask again from <b><When at={x.mindFrom} /></b>.</p>
        : <><p>You can still stop, but not tonight. Three days after you ask, you get 12 hours in which you can open the passcode. You can cancel at any time, and if you do nothing, your commitment carries on.</p>
          <div><button className="btn alt" disabled={busy} onClick={() => op('change_mind')}>{busy ? 'One moment…' : 'Start the three day wait'}</button></div></>}
    </div></details>
    <details><summary>Something is wrong</summary><Help device={device} ops={ops} mail={mail} /></details>
  </section>
}

function Help({ device, ops: { op, busy, error }, mail }: { device: Device; ops: Ops; mail?: boolean }) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const x = device.exits
  const list = [...reasons, x ? ['fault', 'Something isn’t working'] : ['other', 'Something else']]
  return <div className="stack">
    <p>Phone calls and emergency calls always work, and so do the apps you allowed. If someone is in danger, call your local emergency number.</p>
    {device.recovery === 'partner' && <p>The quickest way is the person you trust. They can reset the passcode with their Apple Account.</p>}
    {device.recovery === 'own' && <p>In Standard, your own Apple Account can reset the passcode. That works on your device, without us.</p>}
    <p>{x ? 'You can also ask us. A person reads it, and can open your passcode sooner if it’s urgent.' : 'You can also ask us.'} {mail && 'We check that it’s you by email. '}{x?.helpOpensAlone === false ? 'You’ve asked before in this commitment, so this time it opens only when a person agrees.' : x ? 'If nobody has answered after 24 hours, it opens by itself.' : 'Then there’s a 24 hour wait.'} You can cancel at any point. We keep a record of the request.</p>
    <fieldset><legend>What is it about?</legend><div className="segment">{list.map(([v, l]) => <label key={v}><input type="radio" name="reason" checked={reason === v} onChange={() => setReason(v)} />{l}</label>)}</div></fieldset>
    {x && <label className="field">What has happened?<textarea value={note} maxLength={1000} style={{ minHeight: 80 }} onChange={(e) => setNote(e.target.value)} /><small>A sentence is enough. Leave out anything private you’d rather not share. We delete this text after 30 days.</small></label>}
    {!x && <Problem>{error}</Problem>}
    <div className="actions"><button className="btn alt" disabled={!reason || !!x && note.trim().length < 10 || busy} onClick={() => op('emergency', { reason, note })}>{busy ? 'One moment…' : 'Ask for an emergency release'}</button></div>
    <p className="small soft">Can’t wait a day, for safety or health? Send the request, then <a href="/support?topic=emergency">write to us</a>. We can shorten the wait.</p>
  </div>
}

const kinds = [['other', 'I’ve changed my mind'], ['safety', 'Someone’s safety'], ['health', 'Health or care'], ['work', 'Work or travel'], ['fault', 'Something isn’t working']]
/** The one way out of a lockdown before its date. The wait and the window are the database's. */
export function StopEarly({ device, ops, mail }: { device: Device; ops: Ops; mail?: boolean }) {
  const { op, run, busy, error, router } = ops
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [sure, setSure] = useState(false)
  const e = device.emergency, x = device.exits
  const cancel = <button className="btn alt" disabled={busy} onClick={() => op('emergency_cancel')}>Cancel and keep going</button>
  if (e?.stage === 'open') return <section className="note warn stack tight"><h2>You can open your passcode</h2><p>This ends the lockdown now. The offer closes on <b><When at={e.closesAt!} /></b>. If you do nothing, the lockdown carries on.</p>
    <label className="check"><input type="checkbox" checked={sure} onChange={(v) => setSure(v.target.checked)} /><span>I’ve thought about it, and I want to end this lockdown.</span></label>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={!sure || busy} onClick={() => run(() => revealCode(device.id), false).then((r) => r?.ok && router.refresh())}>{busy ? 'One moment…' : 'End it and open my passcode'}</button>{cancel}</div></section>
  const urgent = !!reason && reason !== 'other'
  const about = (list: string[][]) => <>
    <fieldset><legend>What has happened?</legend><div className="segment">{list.map(([v, l]) => <label key={v}><input type="radio" name="reason" checked={reason === v} onChange={() => setReason(v)} />{l}</label>)}</div></fieldset>
    {urgent && <label className="field">Tell us in a sentence<textarea value={note} maxLength={1000} style={{ minHeight: 80 }} onChange={(v) => setNote(v.target.value)} /><small>Leave out anything private you’d rather not share. We delete this text after 30 days.</small></label>}
  </>
  const send = (label: string) => <button className="btn alt" disabled={!reason || urgent && note.trim().length < 10 || busy} onClick={async () => { if ((await op('stop', { reason, note }))?.ok) { setReason(''); setNote('') } }}>{busy ? 'One moment…' : label}</button>
  if (e) return <section className="note stack tight"><h2>{e.urgent ? 'A person will read your request' : 'You asked to stop early'}</h2>
    <p>{e.urgent && 'They can open your passcode sooner. If nobody has, you '}{!e.urgent && 'You '}can open it yourself from <b><When at={e.releaseAt!} /></b>, for 12 hours. If you do nothing, your lockdown carries on.</p>
    {e.urgent ? <p>{mail ? 'We’ll reply by email.' : <>Our reply appears on your <a href="/support">help page</a>.</>} Calls and the apps you allowed still work. If someone is in danger, call your local emergency number.</p>
      : <details><summary>Something is wrong</summary><div className="stack">{about(kinds.slice(1))}<p className="small soft">A person reads it, and can open your passcode sooner. The wait you’ve started keeps running.</p><div>{send('Ask a person to look')}</div></div></details>}
    <Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  const blocked = reason === 'other' && (x?.endsFirst || x?.mindFrom)
  return <details id="emergency"><summary>Get help or stop early</summary><div className="stack">
    <p>Phone calls and emergency calls always work, and so do the apps you allowed. If someone is in danger, call your local emergency number.</p>
    <p>To stop early, ask here. Three days later, you get 12 hours in which you can open your passcode. You can cancel at any time. If something is wrong, a person reads your request too, and can open it sooner.</p>
    {about(kinds)}
    {blocked ? <p>{x?.endsFirst ? 'Your date comes before the three days would be up. You’re nearly there.' : <>You asked not long ago. You can ask again from <b><When at={x!.mindFrom!} /></b>.</>}</p>
      : <div>{send(urgent ? 'Send the request' : 'Start the three day wait')}</div>}
    <Problem>{error}</Problem>
  </div></details>
}
