'use client'
import { dayCount } from '@/lib/format'
import { billed, dollars, plans, saving, type Plan } from '@/lib/plans'
import type { PlanId } from '@/lib/types'

const each = (p: Plan) => `US${dollars(p.months ? p.cents / p.months : p.cents)} ${p.months ? 'a month' : 'once'}`
/** What to know before paying, wherever a plan is one step from checkout. The full list is on the price page. */
export const PayNote = () => <p className="small soft">You can get a full refund within 7 days of your first payment. Subscriptions renew until you cancel. Setup takes about half an hour and needs a second Apple Account, which is free. <a href="/pricing#before">Before you pay</a></p>
export const PlanLine = ({ plan: p }: { plan: Plan }) => <><b>{p.name}, {each(p)}.</b> {billed(p)}. Up to {dayCount(p.maxDays)} per lockdown.</>
/** A plan has to cover the length already chosen, so the ones that don't can't be picked. */
export function PickPlan({ plan, days, onPlan }: { plan: PlanId; days: number; onPlan: (p: PlanId) => void }) {
  return <section className="stack tight"><h2>Choose a plan</h2>
    <p>Every plan is the same porn blocker.</p>
    <div className="options" role="radiogroup" aria-label="Plan">{(['annual', 'monthly', 'semiannual', 'lifetime'] as const).map((id) => {
      const p = plans.find((x) => x.id === id)!, short = p.maxDays < days
      return <label className="option" key={id}><input type="radio" name="plan" value={id} checked={plan === id} disabled={short} onChange={() => onPlan(id)} />
        <span><b>{p.name}, {each(p)}</b>{saving(p) > 0 && <em>Save {saving(p)}%</em>}<small>{billed(p)}. Up to {dayCount(p.maxDays)} per lockdown{short && `, so it can’t cover ${dayCount(days)}`}.</small></span></label>
    })}</div><PayNote /></section>
}
