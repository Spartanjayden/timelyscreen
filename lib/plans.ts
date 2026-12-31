import type { PlanId } from './types'

/** Every price, on the site, in Stripe and in what we tell Meta. */
export const currency = 'CAD'
/** Prices are in Canadian cents. scripts/setup-stripe.mjs creates matching Stripe prices from this list. */
export type Plan = {
  id: PlanId
  name: string
  cents: number
  months: number | null
  maxDays: number
  maxDevices: number
}
export const plans: Plan[] = [
  { id: 'monthly', name: 'Monthly', cents: 2000, months: 1, maxDays: 30, maxDevices: 5 },
  { id: 'semiannual', name: 'Six months', cents: 9000, months: 6, maxDays: 180, maxDevices: 5 },
  { id: 'annual', name: 'Annual', cents: 12000, months: 12, maxDays: 365, maxDevices: 5 },
  { id: 'lifetime', name: 'Lifetime', cents: 29700, months: null, maxDays: 365, maxDevices: 10 },
]
export const lookupKey = (id: PlanId) => `timelyscreen_${id}`
export const planName = (id: PlanId | null) => plans.find((p) => p.id === id)?.name ?? 'No plan'
/** The amount with its sign. Say `money` wherever the currency isn't already beside it. */
export const dollars = (cents: number) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`
export const money = (cents: number) => 'CA' + dollars(cents)
/** Percent less than paying monthly for the same time. */
export const saving = (p: Plan) => p.months ? Math.round(100 * (1 - p.cents / p.months / plans[0].cents)) : 0
export function billed(p: Plan) {
  if (!p.months) return 'One payment, no renewal'
  if (p.months === 1) return 'Billed every month'
  return `Billed ${money(p.cents)} every ${p.months === 12 ? 'year' : `${p.months} months`}`
}
/** Free days on a first subscription. The database limits a lockdown to the same length until the first payment (`ts_private.access`). */
export const trialDays = 7
/** Once per account: Stripe already knows anyone who has subscribed or paid before. Lifetime is one payment, so it has no trial. */
export const trialFor = (p: Plan, customer: boolean) => !!p.months && !customer
export const afterTrial = (p: Plan) => `Free for ${trialDays} days, then ${money(p.cents)} every ${p.months === 12 ? 'year' : p.months === 1 ? 'month' : `${p.months} months`}`
/** The plan in a link back to the price page, which is how a choice is carried through signing up. */
export const planPath = (id: PlanId) => '/pricing?plan=' + id
export const planIn = (path: unknown) => plans.find((p) => path === planPath(p.id))
