import 'server-only'
import Stripe from 'stripe'

/** Billing stays closed until a key is configured. The pricing page says so rather than failing. */
export const billingOpen = () => Boolean(process.env.STRIPE_SECRET_KEY)
export function stripe() {
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    maxNetworkRetries: 2,
    ...(base && { host: base.hostname, port: base.port, protocol: base.protocol.slice(0, -1) as 'http' | 'https' }),
  })
}
