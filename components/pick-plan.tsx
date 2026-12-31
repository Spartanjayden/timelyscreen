'use client'
import { dayCount } from '@/lib/format'
import { afterTrial, billed, dollars, plans, saving, trialDays, trialFor, type Plan } from '@/lib/plans'
import type { PlanId } from '@/lib/types'

const each = (p: Plan) => `US${dollars(p.months ? p.cents / p.months : p.cents)} ${p.months ? 'a month' : 'once'}`
/** What to know before paying, wherever a plan is one step from checkout. The full list is on the price page. */
export const PayNote = ({ trial }: { trial?: boolean }) => <p className="small soft">{trial && <>You enter a card to start the trial. Cancel in your account within {trialDays} days and you pay nothing. During the trial, a lockdown can last up to {trialDays} days. </>}You can get a full refund within 7 days of your first payment. Subscriptions renew until you cancel. Setup takes about half an hour and needs a second Apple Account, which is free. <a href="/pricing#before">Before you pay</a></p>
export const PlanLine = ({ plan: p, trial }: { plan: Plan; trial?: boolean }) => <><b>{p.name}, {each(p)}.</b> {trial ? afterTrial(p) + ', until you cancel' : billed(p)}. Up to {dayCount(p.maxDays)} per lockdown.</>
/** A plan has to cover the length already chosen, so the ones that don't can't be picked. */
export function PickPlan({ plan, days, customer, onPlan }: { plan: PlanId; days: number; customer: boolean; onPlan: (p: PlanId) => void }) {
  return <section className="stack tight"><h2>Choose a plan</h2>
    <p>Every plan is the same porn blocker.</p>
    <div className="options" role="radiogroup" aria-label="Plan">{(['annual', 'monthly', 'semiannual', 'lifetime'] as const).map((id) => {
      const p = plans.find((x) => x.id === id)!, short = p.maxDays < days
      return <label className="option" key={id}><input type="radio" name="plan" value={id} checked={plan === id} disabled={short} onChange={() => onPlan(id)} />
        <span><b>{p.name}, {each(p)}</b>{saving(p) > 0 && <em>Save {saving(p)}%</em>}<small>{trialFor(p, customer) ? afterTrial(p) : billed(p)}. Up to {dayCount(p.maxDays)} per lockdown{short && `, so it can’t cover ${dayCount(days)}`}.</small></span></label>
    })}</div>
    {days > trialDays && trialFor(plans.find((x) => x.id === plan)!, customer) && <p className="note">The free trial covers a lockdown of up to {trialDays} days. To start with {dayCount(days)}, choose “Pay today instead” at the last step.</p>}
    <PayNote trial={trialFor(plans.find((x) => x.id === plan)!, customer)} /></section>
}
