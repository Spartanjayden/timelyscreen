import { listed } from '@/components/describe'
import { ActionForm } from '@/components/forms'
import { checkout } from '@/lib/actions'
import { offers } from '@/lib/api'
import { dayCount } from '@/lib/format'
import { billed, dollars, plans, saving, type Plan } from '@/lib/plans'
import { billingOpen } from '@/lib/stripe'
import type { Account } from '@/lib/types'

/** The only place prices are shown, so every page agrees on them, on what to know first, and on whether checkout is open. */
export async function Plans({ account, wanted, signedIn, level = 'h2' }: { account?: Account | null; wanted?: string; signedIn: boolean; level?: 'h2' | 'h3' }) {
  const { selling, lockdown } = await offers(), open = billingOpen() && selling, H = level
  const buy = (p: Plan) => account?.entitled && account.plan === p.id ? <p><b>Your current plan</b></p>
    : !open || account?.entitled && account.plan === 'lifetime' ? null
    : <ActionForm action={checkout} hidden={{ plan: p.id }} label={signedIn && account?.entitled && p.months ? 'Change plan' : `Choose ${p.name.toLowerCase()}`} alt={p.id !== (wanted ?? 'annual')} />
  const price = (p: Plan) => <p className="price nums"><small>US</small>{dollars(p.months ? p.cents / p.months : p.cents)}<small>{p.months ? 'a month' : 'once'}</small></p>
  const size = (p: Plan) => `Lockdowns up to ${dayCount(p.maxDays)}, on up to ${p.maxDevices} devices`
  const card = (p: Plan) => <section className="tier" key={p.id} aria-labelledby={'plan-' + p.id}>
    <H id={'plan-' + p.id}>{p.name}{saving(p) > 0 && <em>Save {saving(p)}%</em>}</H>{price(p)}
    <p><b>{billed(p)}</b></p><p className="small">{size(p)}.</p>{buy(p)}
  </section>
  const main = ['annual', 'monthly'].map((id) => plans.find((p) => p.id === id)!), rest = plans.filter((p) => !main.includes(p))
  return <div className="stack">
    {!billingOpen() ? <p className="note" role="status">Checkout is not open yet, so nobody can be charged. You can <a href="/demo">try the practice</a> now.</p>
      : !selling && <p className="note" role="status"><b>New lockdowns aren’t open yet, so there’s nothing to buy.</b> We only open a device and version once we’ve tested the lock on a real one. You can <a href="/demo">try the practice</a> now.</p>}
    <div className="tiers">{main.map(card)}</div>
    <details className="more" open={rest.some((p) => p.id === wanted || p.id === account?.plan)}><summary>Six months or lifetime</summary><div className="tiers">{rest.map(card)}</div></details>
    <div className="sure"><b>7-day refund, in full</b><p>Not for you? Ask within 7 days of your first payment and you get all of it back. A refund doesn’t open a passcode early: a running lockdown keeps its date, and you still get your code. <a href="/terms#refunds">How refunds work</a>.</p></div>
    <dl className="facts before" id="before">
      <dt>Works on</dt><dd>{lockdown.length ? <>{listed(lockdown)}. Check in Settings, General, About.</> : 'No device yet. We’re not selling a lockdown until we’ve tested it.'}</dd>
      <dt>You’ll need</dt><dd>About half an hour, and a second Apple Account. It’s free, and you make it during setup. <a href="/guides/recovery">See why</a>.</dd>
      <dt>First lockdown</dt><dd>1 to 7 days. After one full run, as long as your plan allows.</dd>
      <dt>Renewal</dt><dd>Subscriptions renew until you cancel, which you can do at any time in your account. Lifetime is one payment.</dd>
      <dt>If you cancel</dt><dd>Your code still comes back on its date.</dd>
    </dl>
  </div>
}
