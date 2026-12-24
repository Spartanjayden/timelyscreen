import { redirect } from 'next/navigation'
import { NewDevice } from '@/components/new-device'
import { requireOverview } from '@/lib/api'

export const metadata = { title: { absolute: 'Add a device' } }
export default async function New() {
  const { account, devices, lockdown = [], modes = false } = await requireOverview('/devices/new')
  if (!account.entitled) redirect('/pricing')
  if (devices.length >= account.maxDevices) redirect('/dashboard')
  return (
    <main id="main"><div className="narrow stack">
      <div className="stack tight"><h1>Which device is it?</h1><p className="soft">It should be your own, and not managed by a school, employer or family organizer.</p></div>
      <NewDevice open={lockdown} modes={modes} />
      <p><a href="/dashboard">Back to devices</a></p>
    </div></main>
  )
}
