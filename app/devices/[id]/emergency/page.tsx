import { redirect } from 'next/navigation'
import { ConfirmEmergency } from '@/components/confirm-emergency'
import { requireOverview } from '@/lib/api'

export const metadata = { title: { absolute: 'Confirm your request' }, referrer: 'no-referrer' as const }
/** Opened from the email. Mail scanners open links too, so nothing happens until a button is pressed. */
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ token?: string }> }) {
  const { id } = await params, { token } = await searchParams
  const { devices } = await requireOverview(`/devices/${encodeURIComponent(id)}/emergency?token=${encodeURIComponent(token ?? '')}`)
  const device = devices.find((d) => d.id === id)
  if (!device || device.emergency?.stage !== 'confirm') redirect(device ? '/devices/' + device.id : '/dashboard')
  return <main id="main"><ConfirmEmergency device={device} token={token ?? ''} /></main>
}
