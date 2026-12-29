import 'server-only'
import Stripe from 'stripe'
import { accountsOff } from './supabase'

/** Billing stays closed until a key is configured. The pricing page says so rather than failing. */
export const billingOpen = () => Boolean(process.env.STRIPE_SECRET_KEY) || accountsOff // a preview shows the page as sold, but nobody can sign in there to pay
export function stripe() {
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    maxNetworkRetries: 2,
    ...(base && { host: base.hostname, port: base.port, protocol: base.protocol.slice(0, -1) as 'http' | 'https' }),
  })
}
