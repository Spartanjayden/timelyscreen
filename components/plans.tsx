import { ActionForm } from '@/components/forms'
import { checkout } from '@/lib/actions'
import { offers } from '@/lib/api'
import { dayCount } from '@/lib/format'
import { billed, dollars, plans } from '@/lib/plans'
import { billingOpen } from '@/lib/stripe'
import type { Account } from '@/lib/types'

/** The only place prices are shown, so every page agrees on them and on whether checkout is open. */
export async function Plans({ account, wanted, signedIn, level = 'h2' }: { account?: Account | null; wanted?: string; signedIn: boolean; level?: 'h2' | 'h3' }) {
  const { selling } = await offers(), open = billingOpen() && selling, H = level
  return <div className="stack">
    {!billingOpen() ? <p className="note" role="status">Checkout is not open yet, so nobody can be charged. You can <a href="/demo">try the practice</a> now.</p>
      : !selling && <p className="note" role="status"><b>New lockdowns aren’t open yet, so there’s nothing to buy.</b> We only open a device and version once we’ve tested the lock on a real one. You can <a href="/demo">try the practice</a> now.</p>}
    <div className="plans">{plans.map((p) => (
      <section className="plan" key={p.id} aria-labelledby={'plan-' + p.id}>
        <H id={'plan-' + p.id}>{p.name}</H>
        <p className="price nums">{dollars(p.months ? p.cents / p.months : p.cents)}<small>{p.months ? 'a month' : 'once'}</small></p>
        <div className="stack"><p><b>Up to {dayCount(p.maxDays)} at a time, {p.maxDevices} devices</b></p><p className="small">{billed(p)}</p></div>
        {account?.entitled && account.plan === p.id ? <p><b>Your current plan</b></p>
          : !open || account?.entitled && account.plan === 'lifetime' ? <span />
          : <ActionForm action={checkout} hidden={{ plan: p.id }} label={signedIn && account?.entitled && p.months ? 'Change plan' : `Choose ${p.name.toLowerCase()}`} alt={p.id !== (wanted ?? 'annual')} />}
      </section>
    ))}</div>
    <p><b>Your code comes back on its date even if you cancel.</b> Every plan has every feature. They differ in how long one lockdown can be, and how many devices you can set up.</p>
  </div>
}
