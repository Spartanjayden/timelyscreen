import { notFound } from 'next/navigation'
import { DeviceView } from '@/components/device-view'
import { requireOverview } from '@/lib/api'

export const metadata = { title: { absolute: 'Your device' } }
export default async function DevicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { devices, account, now, practiced, strict, strictFirst, lockdown, lockdownFirst, modes, mail } = await requireOverview('/devices/' + encodeURIComponent(id))
  const device = devices.find((d) => d.id === id)
  if (!device) notFound()
  return <main id="main"><DeviceView key={device.id} device={device} account={account} now={now} practiced={practiced} strict={strict} strictFirst={strictFirst} lockdown={lockdown} lockdownFirst={lockdownFirst} modes={modes} mail={mail} /></main>
}
