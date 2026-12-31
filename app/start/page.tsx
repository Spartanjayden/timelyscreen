import { Ads } from '@/components/ads'
import { StartSetup } from '@/components/setup'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { page } from '@/lib/seo'
import { billingOpen } from '@/lib/stripe'

export const metadata = page('Set up your porn blocker', 'See what DETOXX blocks on your iPhone, and choose how long it lasts. Porn sites are blocked 24 hours a day.', '/start')
export default async function Start() {
  const [user, { lockdown, selling }] = await Promise.all([currentUser(), offers()])
  const mine = user ? await requireOverview('/start') : null, most = mine?.account.maxDays
  return <main id="main"><StartSetup open={lockdown} selling={selling && billingOpen()} signedIn={!!user} customer={!!mine?.account.customer} planned={!!most} max={most || 365} then={user ? '/devices/new' : '/signup'} /><Ads page="/start" /></main>
}
