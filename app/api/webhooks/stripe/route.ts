import { after } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { tell } from '@/lib/meta'
import { billingOpen, stripe } from '@/lib/stripe'
import { supabaseKey, supabaseUrl } from '@/lib/supabase'

/** Passes the untouched body to the database, which verifies Stripe's signature itself. */
export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature')
  if (!signature) return new Response('Missing signature', { status: 400 })
  const db = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } })
  const body = await request.text()
  const { data, error } = await db.rpc('ts_billing_webhook', { body, signature })
  if (error) {
    console.error('billing webhook', error.hint ?? error.code)
    return new Response('Not accepted', { status: error.hint === 'bad_signature' ? 400 : 500 })
  }
  // Someone moved from a subscription to lifetime access: stop the subscription renewing.
  if (data?.cancel && billingOpen()) {
    await stripe().subscriptions.update(data.cancel, { cancel_at_period_end: true }).catch(() => console.error('could not stop replaced subscription'))
  }
  // The signature is good. Tell Meta about a paid order, if the buyer allowed that when they started it.
  const { type, data: { object: o } } = JSON.parse(body), m = o.metadata ?? {}
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(type) && o.payment_status === 'paid' && m.ads === 'yes')
    after(() => tell('Purchase', { id: 'paid-' + o.id, page: '/pricing', who: { fbp: m.fbp, fbc: m.fbc, ua: m.ua, ip: m.ip }, email: o.customer_details?.email, user: o.client_reference_id, country: o.customer_details?.address?.country, data: { currency: String(o.currency).toUpperCase(), value: o.amount_total / 100, content_name: m.plan } }))
  return Response.json({ received: true })
}
