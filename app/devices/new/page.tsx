import { redirect } from 'next/navigation'
import { ActionForm } from '@/components/forms'
import { Prefill } from '@/components/new-device'
import { addDevice } from '@/lib/actions'
import { requireOverview } from '@/lib/api'

export const metadata = { title: { absolute: 'Add a device' } }
export default async function NewDevice() {
  const { account, devices } = await requireOverview('/devices/new')
  if (!account.entitled) redirect('/pricing')
  if (devices.length >= account.maxDevices) redirect('/dashboard')
  return (
    <main id="main"><div className="narrow stack">
      <div className="stack tight"><h1>Which device is it?</h1><p className="soft">It should be your own, and not managed by a school, employer or family organizer.</p></div>
      <ActionForm action={addDevice} label="Continue">
        <Prefill />
        <fieldset><legend>Device</legend><div className="segment">
          {[['iphone', 'iPhone'], ['ipad', 'iPad'], ['mac', 'Mac']].map(([v, l], i) => <label key={v}><input type="radio" name="kind" value={v} defaultChecked={!i} required />{l}</label>)}
        </div></fieldset>
        <fieldset><legend>Software version</legend><div className="segment">
          <label><input type="radio" name="os" value="27" defaultChecked required />27 or later</label><label><input type="radio" name="os" value="26" />26 or earlier</label>
        </div><p className="soft small" style={{ marginTop: 10 }}>Look in Settings, General, About. On a Mac, choose the Apple menu, then About This Mac. You can change this later.</p></fieldset>
        <label className="field">Name<input name="name" required maxLength={48} placeholder="My iPhone" autoComplete="off" /><small>So you can tell your devices apart.</small></label>
      </ActionForm>
      <p><a href="/dashboard">Back to devices</a></p>
    </div></main>
  )
}
