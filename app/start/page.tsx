import { Ads } from '@/components/ads'
import { StartSetup } from '@/components/setup'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { page } from '@/lib/seo'

export const metadata = page('Set up your porn blocker', 'See what DETOXX blocks on your iPhone, and choose how long it lasts. Porn sites are blocked 24 hours a day.', '/start')
export default async function Start() {
  const [user, { lockdown }] = await Promise.all([currentUser(), offers()])
  const mine = user ? await requireOverview('/start') : null, first = mine?.lockdownFirst ?? true, most = mine?.account.maxDays || 7
  return <main id="main"><StartSetup open={lockdown} first={first} max={first ? Math.min(7, most) : most} then={user ? '/devices/new' : '/signup'} /><Ads page="/start" /></main>
}
