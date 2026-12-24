import { Ads } from '@/components/ads'
import { Plans } from '@/components/plans'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { listed } from '@/components/describe'
import { planName } from '@/lib/plans'
import { page } from '@/lib/seo'

export const metadata = page('Pricing', 'Four plans with every feature. They differ in how long one lockdown can be. Your code comes back even if you cancel.', '/pricing')
export default async function Pricing({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: wanted } = await searchParams
  const [user, { lockdown }] = await Promise.all([currentUser(), offers()])
  const account = user ? (await requireOverview('/pricing')).account : null
  return (
    <main id="main"><Ads page="/pricing" /><div className="wrap stack wide">
      <h1 className="big">Pay for time, not features.</h1>
      <Plans account={account} wanted={wanted} signedIn={!!user} />
      <div className="stack tight small soft" style={{ maxWidth: 680 }}>
        <p><b>Before you pay:</b> {lockdown.length ? <>lockdowns work on {listed(lockdown)}. Check yours in Settings, General, About.</> : 'no device can start a lockdown yet. We’re not selling one until we’ve tested it.'} You’ll also create a second Apple Account during setup, which is free and used for nothing else. <a href="/guides/recovery">See why</a>. Your first lockdown can be up to 7 days.</p>
        <p>Prices are in US dollars. Stripe handles payment, and we never see your card number. Subscriptions renew until you cancel, which you can do at any time from your account. You keep access until the end of the period you paid for.</p>
        <p><b>7-day refund:</b> ask within 7 days of your first payment and you get all of it back. A refund doesn’t open a passcode early: a running lockdown keeps its date. <a href="/terms#refunds">How refunds work</a>.</p>
        <p>If your plan ends while a lockdown is running, nothing changes on your device, and you can still get your code on the date you chose.</p>
        {account?.entitled && <p>You are on {planName(account.plan)}. Changes to a subscription open in Stripe’s billing page.</p>}
      </div>
    </div></main>
  )
}
