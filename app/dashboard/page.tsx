import { Calendar } from '@/components/calendar'
import { listOf, recoveries } from '@/components/describe'
import { PaymentPending } from '@/components/forms'
import { Remaining, When } from '@/components/when'
import { requireOverview } from '@/lib/api'
import { dayCount } from '@/lib/format'
import { buildGuide } from '@/lib/guide'
import { daysIn, isRunning, nextMilestone, totals } from '@/lib/history'
import { billingOpen } from '@/lib/stripe'
import type { Device, Status } from '@/lib/types'

export const metadata = { title: { absolute: 'Your devices' } }
const next: Record<Status, [string, string]> = {
  draft: ['Not set up yet. Nothing is locked.', 'Set up'], configuring: ['Setup in progress. Nothing is locked.', 'Continue setup'], ready_for_passcode: ['Settings done. Next, the passcode.', 'Set the passcode'],
  passcode_issued: ['Passcode setup stopped early. Your code is safe.', 'Pick up where I left off'], recovery_required: ['Passcode setup stopped early. Your code is safe.', 'Pick up where I left off'], awaiting_confirmation: ['Final checks left. Nothing has started.', 'Finish setup'],
  active: ['', 'View'], extended: ['', 'View'], expired: ['Complete. Extend it, or get your passcode.', 'Extend or finish'], revealed: ['Passcode shown. Turn it off on your device.', 'Finish'], completed: ['Finished. Nothing is locked.', 'View'],
}
function progress(d: Device) {
  if (d.status !== 'configuring') return null
  const n = buildGuide(d).length
  return `Step ${Math.min(d.guideStep + 1, n)} of ${n}`
}
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams
  const { devices, account, now, history = [], operator } = await requireOverview('/dashboard')
  const t = Date.parse(now), sum = totals(history, t)
  const running = (d: Device) => d.status === 'active' || d.status === 'extended'
  const urgent = (d: Device) => !running(d) && d.status !== 'completed'
  const full = account.entitled && devices.length >= account.maxDevices
  return (
    <main id="main"><div className="wrap stack wide">
      <div className="actions split"><h1>Your devices</h1><div className="actions">{operator && <a href="/operator">Support desk</a>}{devices.length > 0 && account.entitled && !full && <a className="btn alt" href="/devices/new">Add a device</a>}</div></div>
      {checkout === 'done' && !account.entitled && <PaymentPending />}
      {checkout === 'done' && account.entitled && !devices.length && <p className="note" role="status">Your plan is ready. Add your first device to begin.</p>}
      {account.status === 'past_due' && <p className="note warn">Your last payment failed. <a href="/account">Update your card</a> to keep your plan. Your passcodes are safe.</p>}
      {!account.entitled && devices.length > 0 && <p className="note">You have no active plan. You can still get each passcode on its date. <a href="/pricing">Choose a plan</a> to extend or add devices.</p>}
      {history.length > 0 && <div className="stack tight"><dl className="figures nums">
        <div><dt>Days committed</dt><dd>{sum.committed}</dd></div>
        <div><dt>Longest finished</dt><dd>{sum.longest ? dayCount(sum.longest) : 'None yet'}</dd></div>
        <div><dt>Running now</dt><dd>{sum.running}</dd></div>
      </dl></div>}
      {devices.length ? (
        <div className="devices">{devices.map((d) => {
          const lock = d.rules === 3, mark = running(d) && !lock ? nextMilestone(d.startedAt!, d.unlockAt!, t) : null
          return (
            <section className="device" key={d.id} aria-labelledby={'d' + d.id}>
              <div className="stack tight"><h2 id={'d' + d.id}><a href={'/devices/' + d.id}>{d.name}</a></h2>
                <p>{running(d) ? <><b><Remaining short until={d.unlockAt!} now={now} /></b>, until <When at={d.unlockAt!} day /></> : <>{next[d.status][0]} {progress(d)}</>}</p>
                {running(d) && <p className="soft small">{lock && 'Blocked 24 hours a day: '}{listOf(d.restrictions)}.{!lock && <> Mode: {recoveries[d.recovery ?? 'own'].name} ({recoveries[d.recovery ?? 'own'].strength.toLowerCase()}).</>}{mark && <> Next milestone: {dayCount(mark.days)}, on <When at={mark.at} day />.</>}</p>}
                {d.emergency && <p className="small"><b>{d.emergency.kind === 'stop' && d.emergency.stage !== 'open' ? d.emergency.urgent ? 'A person will read your request.' : 'You asked to stop early. Waiting.' : d.emergency.kind !== 'help' ? d.emergency.stage === 'open' ? 'You can open your passcode now.' : 'You asked to stop early. Waiting.' : d.emergency.stage === 'open' ? 'Your emergency request is ready.' : d.emergency.stage === 'review' ? 'A person is looking at your request.' : d.emergency.stage === 'waiting' ? 'Emergency request waiting.' : 'Emergency request: check your email.'}</b></p>}
              </div>
              <a className={'btn small' + (urgent(d) ? '' : ' alt')} href={'/devices/' + d.id}>{next[d.status][1]}<span className="sr"> {d.name}</span></a>
              {running(d) && !lock && <Calendar from={d.startedAt!} to={d.unlockAt!} now={now} />}
            </section>
          )
        })}</div>
      ) : account.entitled ? (
        <div className="stack" style={{ maxWidth: 580 }}><p>Setup takes about half an hour, and you can stop and come back. You’ll need an email address for a second Apple Account.</p><div className="actions"><a className="btn" href="/devices/new">Add your first device</a><a className="link" href="/start">See what it blocks</a></div></div>
      ) : checkout !== 'done' && (
        <div className="stack" style={{ maxWidth: 580 }}><p>{billingOpen() ? 'You need a plan before you add a device.' : 'You need a plan before you add a device. Checkout is not open yet, so nobody can be charged.'}</p><div className="actions"><a className="btn" href="/pricing">See plans</a><a className="link" href="/demo">Try the demo</a></div></div>
      )}
      {full && <p className="soft">You’re using all {account.maxDevices} devices on your plan. Remove a finished one to add another.</p>}
      {history.length > 0 && <section className="stack tight"><h2>History</h2><table className="log wide"><thead><tr><th scope="col">Device</th><th scope="col">Started</th><th scope="col">Length</th><th scope="col">Result</th></tr></thead><tbody>
        {history.slice(0, 20).map((h) => <tr key={h.id}><td><b>{h.device}</b></td><td><When at={h.startedAt} day /></td><td>{dayCount(h.days)}{h.extensions > 0 && `, extended ${h.extensions === 1 ? 'once' : h.extensions + ' times'}`}</td><td>{isRunning(h, t) ? `Running, ${dayCount(daysIn(h, t))} in` : h.endedEarlyAt ? `Ended early after ${dayCount(daysIn(h, t))}` : 'Finished'}</td></tr>)}
      </tbody></table></section>}
    </div></main>
  )
}
