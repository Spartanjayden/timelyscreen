import { Laptop, Smartphone, Tablet } from 'lucide-react'
import { PaymentPending } from '@/components/forms'
import { Remaining, When } from '@/components/when'
import { requireOverview } from '@/lib/api'
import type { Device, Status } from '@/lib/types'

export const metadata = { title: 'Your devices' }
const next: Record<Status, [string, string]> = {
  draft: ['Not set up yet', 'Set up'], configuring: ['Part way through setup', 'Continue setup'], ready_for_passcode: ['Limits set. Passcode is next.', 'Set the passcode'],
  passcode_issued: ['Passcode setup stopped early', 'Pick up where I left off'], recovery_required: ['Passcode setup stopped early', 'Pick up where I left off'], awaiting_confirmation: ['One last check before it starts', 'Finish setup'],
  active: ['', 'View'], extended: ['', 'View'], expired: ['Commitment complete. Extend it, or get your passcode.', 'Choose what’s next'], revealed: ['Passcode shown. Turn it off on your device.', 'Finish'], completed: ['Finished', 'View'],
}
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams
  const { devices, account, now } = await requireOverview('/dashboard')
  const running = (d: Device) => d.status === 'active' || d.status === 'extended'
  const urgent = (d: Device) => !running(d) && d.status !== 'completed'
  const full = account.entitled && devices.length >= account.maxDevices
  return (
    <main id="main"><div className="wrap stack wide">
      <div className="actions split"><h1>Your devices</h1>{devices.length > 0 && account.entitled && !full && <a className="btn alt" href="/devices/new">Add a device</a>}</div>
      {checkout === 'done' && !account.entitled && <PaymentPending />}
      {checkout === 'done' && account.entitled && !devices.length && <p className="note" role="status">Your plan is ready. Add your first device to begin.</p>}
      {account.status === 'past_due' && <p className="note warn">Your last payment did not go through. <a href="/account">Update your card</a> to keep your plan. Your passcodes are safe either way.</p>}
      {!account.entitled && devices.length > 0 && <p className="note">You have no active plan. Running commitments carry on, and you can still get each passcode on its date. <a href="/pricing">Choose a plan</a> to extend or add devices.</p>}
      {devices.length ? (
        <div className="devices">{devices.map((d) => {
          const Icon = { iphone: Smartphone, ipad: Tablet, mac: Laptop }[d.kind]
          return (
            <div className="device" key={d.id}>
              <Icon size={24} aria-hidden="true" />
              <div><h2><a href={'/devices/' + d.id}>{d.name}</a></h2><p className="soft">{running(d) ? <><Remaining short until={d.unlockAt!} now={now} />, until <When at={d.unlockAt!} day /></> : next[d.status][0]}</p></div>
              <a className={'btn small' + (urgent(d) ? '' : ' alt')} href={'/devices/' + d.id}>{next[d.status][1]}<span className="sr"> {d.name}</span></a>
            </div>
          )
        })}</div>
      ) : account.entitled ? (
        <div className="stack" style={{ maxWidth: 560 }}><p>Add the iPhone, iPad or Mac you want to set limits on. Setup takes about 15 minutes, and you can stop and come back.</p><div><a className="btn" href="/devices/new">Add your first device</a></div></div>
      ) : checkout !== 'done' && (
        <div className="stack" style={{ maxWidth: 560 }}><p>You need a plan before you add a device. You can try the passcode practice first, to see how it works.</p><div className="actions"><a className="btn" href="/pricing">See plans</a><a className="link" href="/demo">Try the practice</a></div></div>
      )}
      {full && <p className="soft">You are using all {account.maxDevices} devices on your plan. Remove one that is finished to add another.</p>}
    </div></main>
  )
}
