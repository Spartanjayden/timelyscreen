import { createClient } from '@supabase/supabase-js'
import { billingOpen, stripe } from '@/lib/stripe'
import { supabaseKey, supabaseUrl } from '@/lib/supabase'

/** Passes the untouched body to the database, which verifies Stripe's signature itself. */
export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature')
  if (!signature) return new Response('Missing signature', { status: 400 })
  const db = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } })
  const { data, error } = await db.rpc('ts_billing_webhook', { body: await request.text(), signature })
  if (error) {
    console.error('billing webhook', error.hint ?? error.code)
    return new Response('Not accepted', { status: error.hint === 'bad_signature' ? 400 : 500 })
  }
  // Someone moved from a subscription to lifetime access: stop the subscription renewing.
  if (data?.cancel && billingOpen()) {
    await stripe().subscriptions.update(data.cancel, { cancel_at_period_end: true }).catch(() => console.error('could not stop replaced subscription'))
  }
  return Response.json({ received: true })
}
