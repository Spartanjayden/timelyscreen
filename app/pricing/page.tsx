import { Ads } from '@/components/ads'
import { ActionForm } from '@/components/forms'
import { PayNote, PlanLine } from '@/components/pick-plan'
import { Plans } from '@/components/plans'
import { checkout } from '@/lib/actions'
import { currentUser, offers, requireOverview } from '@/lib/api'
import { money, planName, plans, trialDays, trialFor } from '@/lib/plans'
import { page } from '@/lib/seo'
import { billingOpen } from '@/lib/stripe'

export const metadata = page('Pricing', 'Every plan blocks porn sites 24 hours a day. Choose how long a lockdown can last and how many devices you can set up.', '/pricing')
export default async function Pricing({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan: wanted } = await searchParams
  const user = await currentUser()
  const account = user ? (await requireOverview('/pricing')).account : null
  const chosen = account && !account.entitled && billingOpen() && (await offers()).selling && plans.find((p) => p.id === wanted)
  const trial = !!chosen && trialFor(chosen, !!account?.customer)
  return (
    <main id="main"><div className="wrap stack wide">
      <div className="stack tight"><h1 className="big">Pricing</h1><p>Every plan is the same porn blocker, on 24 hours a day. They differ in how long a lockdown can last and how many devices you can set up.</p></div>
      {chosen && <section className="note stack tight" aria-labelledby="chosen"><h2 id="chosen">Your plan</h2><p><PlanLine plan={chosen} trial={trial} /></p><PayNote trial={trial} /><ActionForm action={checkout} hidden={{ plan: chosen.id }} label={trial ? 'Start my free trial' : 'Continue to payment'} />
        {trial && <><p className="small">Want a lockdown longer than {trialDays} days now? Pay {money(chosen.cents)} today and skip the trial.</p><ActionForm action={checkout} hidden={{ plan: chosen.id, now: 'yes' }} label="Pay today instead" alt /></>}</section>}
      <Plans account={account} wanted={wanted} signedIn={!!user} />
      <div className="stack tight small soft" style={{ maxWidth: 680 }}>
        <p>Prices are in Canadian dollars. Stripe handles payment, and we never see your card number. If you cancel, your plan runs until the end of the period you paid for.</p>
        {account?.entitled && <p>You are on {planName(account.plan)}. You can change it on Stripe’s billing page.</p>}
        <p><a href="/security">Security and recovery</a> · <a href="/demo">Try the demo</a></p>
      </div>
    </div><Ads page="/pricing" /></main>
  )
}
