import type { PlanId } from './types'

/** Prices are in US cents. scripts/setup-stripe.mjs creates matching Stripe prices from this list. */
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
  { id: 'annual', name: 'Yearly', cents: 12000, months: 12, maxDays: 365, maxDevices: 5 },
  { id: 'lifetime', name: 'Lifetime', cents: 29700, months: null, maxDays: 365, maxDevices: 10 },
]
export const lookupKey = (id: PlanId) => `timelyscreen_${id}`
export const planName = (id: PlanId | null) => plans.find((p) => p.id === id)?.name ?? 'No plan'
export const dollars = (cents: number) => `$${cents % 100 ? (cents / 100).toFixed(2) : cents / 100}`
export function billed(p: Plan) {
  if (!p.months) return 'One payment'
  if (p.months === 1) return 'Billed every month'
  return `${dollars(p.cents)} billed every ${p.months === 12 ? 'year' : `${p.months} months`}`
}
