import { Ads } from '@/components/ads'
import { Plans } from '@/components/plans'
import { currentUser, requireOverview } from '@/lib/api'
import { planName } from '@/lib/plans'
import { page } from '@/lib/seo'

export const metadata = page('Pricing', 'Every plan has every feature. They differ in how long one lockdown can be. Your code comes back even if you cancel.', '/pricing')
export default async function Pricing({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: wanted } = await searchParams
  const user = await currentUser()
  const account = user ? (await requireOverview('/pricing')).account : null
  return (
    <main id="main"><div className="wrap stack wide">
      <div className="stack tight"><h1 className="big">Pay for time, not features.</h1><p>Every plan has every feature. They differ in how long one lockdown can be, and how many devices you can set up.</p></div>
      <Plans account={account} wanted={wanted} signedIn={!!user} />
      <div className="stack tight small soft" style={{ maxWidth: 680 }}>
        <p>Prices are in US dollars. Stripe handles payment, and we never see your card number. If you cancel, you keep access until the end of the period you paid for.</p>
        {account?.entitled && <p>You are on {planName(account.plan)}. Changes to a subscription open in Stripe’s billing page.</p>}
        <p>Not sure yet? <a href="/security">Read how security and recovery work</a>, or <a href="/demo">try the passcode practice</a>.</p>
      </div>
    </div><Ads page="/pricing" /></main>
  )
}
