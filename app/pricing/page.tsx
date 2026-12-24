import { Plans } from '@/components/plans'
import { currentUser, requireOverview, strictOffers } from '@/lib/api'
import { planName } from '@/lib/plans'
import { page } from '@/lib/seo'

export const metadata = page('Pricing', 'Four plans with every feature. They differ in how long one commitment can be. Your code comes back even if you cancel.', '/pricing')
export default async function Pricing({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: wanted } = await searchParams
  const [user, strict] = await Promise.all([currentUser(), strictOffers()])
  const account = user ? (await requireOverview('/pricing')).account : null
  return (
    <main id="main"><div className="wrap stack wide">
      <h1 className="big">Pay for time, not features.</h1>
      <Plans account={account} wanted={wanted} signedIn={!!user} />
      <div className="stack tight small soft" style={{ maxWidth: 680 }}>
        <p><b>Before you pay:</b> how firm the lock is depends on the mode. {strict.length ? 'Strict works on your own, and only on the versions we’ve tested.' : 'The two we offer today are Standard, which you can undo yourself in minutes, and Accountability, which needs someone you trust. A strict mode for people doing this alone isn’t ready.'} <a href="/guides/recovery">Compare them</a>.</p>
        <p>Prices are in US dollars. Stripe handles payment, and we never see your card number. Subscriptions renew until you cancel, which you can do at any time from your account. You keep access until the end of the period you paid for.</p>
        <p><b>7-day refund:</b> ask within 7 days of your first payment and you get all of it back. A refund doesn’t open a passcode early: a running commitment keeps its date. <a href="/terms#refunds">How refunds work</a>.</p>
        <p>If your plan ends while a commitment is running, nothing changes on your device, and you can still get your code on the date you chose.</p>
        {account?.entitled && <p>You are on {planName(account.plan)}. Changes to a subscription open in Stripe’s billing page.</p>}
      </div>
    </div></main>
  )
}
