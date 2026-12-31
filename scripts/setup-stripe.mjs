// Creates the product, prices, billing portal and webhook in the Stripe account the key belongs to.
// Use a test key first. Safe to run again: it finds what it made before.
//   STRIPE_SECRET_KEY=sk_test_... SITE_URL=https://your-domain node scripts/setup-stripe.mjs
import Stripe from 'stripe'
import { currency, plans, lookupKey } from '../lib/plans.ts'

const { STRIPE_SECRET_KEY: key, SITE_URL: site } = process.env
if (!key || !site?.startsWith('https://')) throw new Error('Set STRIPE_SECRET_KEY and an https SITE_URL.')
if (!/_test_/.test(key) && !process.argv.includes('--live')) throw new Error('This is a live key. Add --live if you mean it.')
const stripe = new Stripe(key)

const products = await stripe.products.list({ limit: 100, active: true })
const product = products.data.find((p) => p.metadata.app === 'timelyscreen') ?? await stripe.products.create({ name: 'DETOXX', metadata: { app: 'timelyscreen' } })
const recurring = []
for (const p of plans) {
  const { data: [old] } = await stripe.prices.list({ lookup_keys: [lookupKey(p.id)], active: true })
  const price = old?.unit_amount === p.cents && old.currency === currency.toLowerCase() ? old : await stripe.prices.create({
    product: product.id, currency: currency.toLowerCase(), unit_amount: p.cents, nickname: p.name, lookup_key: lookupKey(p.id), transfer_lookup_key: true,
    ...(p.months && { recurring: { interval: 'month', interval_count: p.months } }),
  })
  if (p.months) recurring.push(price.id)
  console.log(p.name, price.id)
}
const portal = {
  business_profile: { privacy_policy_url: site + '/privacy', terms_of_service_url: site + '/terms' },
  features: {
    invoice_history: { enabled: true }, payment_method_update: { enabled: true },
    subscription_cancel: { enabled: true, mode: 'at_period_end' },
    subscription_update: { enabled: true, default_allowed_updates: ['price'], proration_behavior: 'create_prorations', products: [{ product: product.id, prices: recurring }] },
  },
}
const { data: configs } = await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 })
if (configs[0]) await stripe.billingPortal.configurations.update(configs[0].id, portal); else await stripe.billingPortal.configurations.create(portal)

const url = site + '/api/webhooks/stripe'
const hooks = await stripe.webhookEndpoints.list({ limit: 100 })
if (hooks.data.some((h) => h.url === url)) console.log('Webhook already exists. Its secret can be read in the Stripe dashboard.')
else {
  const hook = await stripe.webhookEndpoints.create({ url, enabled_events: ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted', 'customer.subscription.paused', 'customer.subscription.resumed', 'charge.refunded'] })
  console.log('\nRun this once in the Supabase SQL editor, then clear your terminal:\n')
  console.log(`select vault.create_secret('${hook.secret}', 'stripe_webhook_secret');`)
}
