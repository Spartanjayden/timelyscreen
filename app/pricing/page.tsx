import { ActionForm } from '@/components/forms'
import { checkout } from '@/lib/actions'
import { currentUser, requireOverview } from '@/lib/api'
import { billed, dollars, planName, plans } from '@/lib/plans'
import { billingOpen } from '@/lib/stripe'

export const metadata = { title: 'Pricing', description: 'Plans for keeping your Screen Time limits, by the month, the year or for life.' }
export default async function Pricing({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: wanted } = await searchParams
  const user = await currentUser()
  const account = user ? (await requireOverview('/pricing')).account : null
  const open = billingOpen()
  return (
    <main id="main"><div className="wrap stack wide">
      <div className="stack tight"><h1>Pick a plan</h1><p className="soft">Every plan includes all limits, guided setup and the passcode voice. They differ in how long one commitment can be.</p></div>
      {!open && <p className="note warn" role="status">Checkout is not open yet. You can create an account and <a href="/demo">try the passcode practice</a> in the meantime.</p>}
      <div className="plans">{plans.map((p) => {
        const current = account?.entitled && account.plan === p.id
        return (
          <section key={p.id} className={'plan' + (p.id === (wanted ?? 'annual') ? ' best' : '')} aria-labelledby={p.id}>
            <h2 id={p.id}>{p.name}</h2>
            <p className="price">{dollars(p.months ? p.cents / p.months : p.cents)}<small>{p.months ? ' a month' : ' once'}</small></p>
            <p className="soft small">{billed(p)}</p>
            <ul className="small"><li>Commit for up to {p.maxDays} days at a time</li><li>Up to {p.maxDevices} devices</li></ul>
            {current ? <p className="note small">Your current plan</p>
              : account?.entitled && account.plan === 'lifetime' ? null
              : open || !user ? <ActionForm action={checkout} hidden={{ plan: p.id }} label={account?.entitled && p.months ? 'Change plan' : `Choose ${p.name.toLowerCase()}`} alt={p.id !== (wanted ?? 'annual')} /> : null}
          </section>
        )
      })}</div>
      <div className="stack tight small soft" style={{ maxWidth: 680 }}>
        <p>Prices are in US dollars. Payment is handled by Stripe, and we never see your card number. Subscriptions renew until you cancel, which you can do at any time from your account. You keep access until the end of the period you paid for.</p>
        <p>If your plan ends while a commitment is running, you can still get your passcode on the date you chose.</p>
        {account?.entitled && <p>You are on {planName(account.plan)}. Changes to a subscription open in Stripe’s billing page.</p>}
      </div>
    </div></main>
  )
}
