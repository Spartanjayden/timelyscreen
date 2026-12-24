'use client'
import { useState } from 'react'
import { revealCode } from '@/lib/actions'
import type { Device } from '@/lib/types'
import { Problem } from './ui'
import type { useOp } from './use-op'
import { When } from './when'

type Ops = ReturnType<typeof useOp>
const reasons = [['safety', 'Someone’s safety'], ['health', 'Health or care'], ['work', 'Work or travel'], ['other', 'Something else']]

export function Emergency({ device, ops, mail }: { device: Device; ops: Ops; mail?: boolean }) {
  const { op, run, busy, error, router } = ops
  const [reason, setReason] = useState('')
  const [sure, setSure] = useState(false)
  const e = device.emergency
  const cancel = <button className="btn alt" disabled={busy} onClick={() => op('emergency_cancel')}>Cancel the request</button>
  if (e?.stage === 'confirm') return <section className="note stack tight"><h2>Check your email</h2><p>We sent you a link to make sure this is you. The 24 hour wait begins when you open it. The link lasts an hour.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  if (e?.stage === 'waiting') return <section className="note stack tight"><h2>Your emergency request is waiting</h2><p>You can open the passcode from <b><When at={e.releaseAt!} /></b>, for two days after that. If things have settled, cancel it and carry on. Nothing is lost.</p><Problem>{error}</Problem><div className="actions">{cancel}</div></section>
  if (e?.stage === 'open') return <section className="note warn stack tight"><h2>You can open your passcode</h2><p>This ends the commitment now. The offer closes on <b><When at={e.closesAt!} /></b>, and the commitment simply carries on.</p>
    <label className="check"><input type="checkbox" checked={sure} onChange={(x) => setSure(x.target.checked)} /><span>I still need it, and I want to end this commitment.</span></label>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn" disabled={!sure || busy} onClick={() => run(() => revealCode(device.id), false).then((r) => r?.ok && router.refresh())}>{busy ? 'One moment…' : 'End it and open my passcode'}</button>{cancel}</div></section>
  return <details id="emergency"><summary>I need to get in before my date</summary><div className="stack">
    <p>Phone calls and emergency calls always work, and so do the apps you allowed. If someone is in danger, call your local emergency number.</p>
    {device.recovery !== 'solo' && <p>{device.recovery === 'partner' ? 'The quickest way is the person you trust. They can reset the passcode with their Apple Account.' : 'Because your own Apple Account is the recovery account, “Forgot Passcode?” on your device works straight away.'}</p>}
    <p>You can also ask us. {mail ? 'We check that it’s you by email, then there’s a 24 hour wait.' : 'There’s a 24 hour wait.'} You can cancel at any point. We keep a record of the request.</p>
    <fieldset><legend>What is it about?</legend><div className="segment">{reasons.map(([v, l]) => <label key={v}><input type="radio" name="reason" checked={reason === v} onChange={() => setReason(v)} />{l}</label>)}</div></fieldset>
    <Problem>{error}</Problem>
    <div className="actions"><button className="btn alt" disabled={!reason || busy} onClick={() => op('emergency', { reason })}>{busy ? 'One moment…' : 'Ask for an emergency release'}</button></div>
    <p className="small soft">Can’t wait a day, for safety or health? Send the request, then <a href="/support?topic=emergency">write to us</a>. We can shorten the wait.</p>
  </div></details>
}
