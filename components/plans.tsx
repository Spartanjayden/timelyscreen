import { listed } from '@/components/describe'
import { ActionForm } from '@/components/forms'
import { checkout } from '@/lib/actions'
import { offers } from '@/lib/api'
import { dayCount } from '@/lib/format'
import { afterTrial, billed, dollars, plans, saving, trialDays, trialFor, type Plan } from '@/lib/plans'
import { billingOpen } from '@/lib/stripe'
import type { Account } from '@/lib/types'

/** Every page that sells agrees on prices, on what to know first, and on whether checkout is open. `short`: the page has already said what it does and needs. */
export async function Plans({ account, wanted, signedIn, level = 'h2', short }: { account?: Account | null; wanted?: string; signedIn: boolean; level?: 'h2' | 'h3'; short?: boolean }) {
  const { selling, lockdown } = await offers(), open = billingOpen() && selling, H = level
  const trial = (p: Plan) => open && trialFor(p, !!account?.customer) && !account?.entitled
  const buy = (p: Plan) => account?.entitled && account.plan === p.id ? <p><b>Your current plan</b></p>
    : !open || account?.entitled && account.plan === 'lifetime' ? null
    : <ActionForm action={checkout} hidden={{ plan: p.id }} label={signedIn && account?.entitled && p.months ? 'Change plan' : trial(p) ? `Try ${p.name.toLowerCase()} free` : `Choose ${p.name.toLowerCase()}`} alt={p.id !== (wanted ?? 'annual')} />
  const price = (p: Plan) => <p className="price nums"><small>CA</small>{dollars(p.months ? p.cents / p.months : p.cents)}<small>{p.months ? 'a month' : 'once'}</small></p>
  const size = (p: Plan) => `Up to ${dayCount(p.maxDays)} per lockdown, ${p.maxDevices} devices`
  const card = (p: Plan) => <section className="tier" key={p.id} aria-labelledby={'plan-' + p.id}>
    <H id={'plan-' + p.id}>{p.name}{saving(p) > 0 && <em>Save {saving(p)}%<span className="sr"> compared with monthly</span></em>}</H>{price(p)}
    <p className="bill"><b>{trial(p) ? afterTrial(p) : billed(p)}</b></p><p className="small">{size(p)}.</p>{buy(p)}
  </section>
  const main = ['annual', 'monthly'].map((id) => plans.find((p) => p.id === id)!), rest = plans.filter((p) => !main.includes(p))
  return <div className="stack">
    {!billingOpen() ? <p className="note" role="status">Checkout is not open yet, so nobody can be charged. You can <a href="/demo">try the demo</a> now.</p>
      : !selling && <p className="note" role="status"><b>New lockdowns aren’t open yet, so there’s nothing to buy.</b> You can <a href="/demo">try the demo</a> now.</p>}
    <div className="tiers">{main.map(card)}</div>
    <details className="more" open={rest.some((p) => p.id === wanted || p.id === account?.plan)}><summary>Six months or lifetime</summary><div className="tiers">{rest.map(card)}</div></details>
    {plans.some(trial) && <div className="sure"><b>Free for {trialDays} days</b><p>You enter a card, and nothing is charged for {trialDays} days. Cancel in your account before then and you pay nothing. A lockdown can last up to {trialDays} days during the trial. One trial per person, and not on Lifetime. <a href="/terms#trial">Trial terms</a></p></div>}
    <div className="sure"><b>Full 7-day refund</b><p>Ask within 7 days of your first payment. A refund doesn’t open a passcode early. <a href="/terms#refunds">How refunds work</a></p></div>
    {short ? <p>Subscriptions renew until you cancel. If you cancel, you still get your passcode on your date.</p> : <dl className="facts before" id="before">
      <dt>What it does</dt><dd>Blocks porn sites 24 hours a day until your date, with Reddit as an option. The same on every plan.</dd>
      <dt>Works on</dt><dd>{lockdown.length ? <>{listed(lockdown)}. <a href="/guides/version-27">Check your version</a></> : 'No device yet.'}</dd>
      <dt>You’ll need</dt><dd>About half an hour, and a second Apple Account, which is free. <a href="/guides/recovery">Learn why</a></dd>
      <dt>Length</dt><dd>From 1 day up to your plan’s limit, or up to 7 days during a free trial. For your first lockdown, we suggest 7 days.</dd>
      <dt>Renewal</dt><dd>Subscriptions renew until you cancel in your account. Lifetime is one payment.</dd>
      <dt>If you cancel</dt><dd>Your plan runs to the end of the time you’ve paid for. You still get your passcode on your date.</dd>
    </dl>}
  </div>
}
