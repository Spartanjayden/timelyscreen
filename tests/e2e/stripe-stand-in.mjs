// A small stand-in for the parts of Stripe's API that the app calls. It takes no money and proves
// only our side of the exchange: requests, redirects and signed webhooks. It is not Stripe.
// It also writes down the ad events that would go to Meta.
import { createHmac, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'

const app = 'http://localhost:3100', sessions = new Map(), calls = [], ads = []
const secret = 'whsec_local_test_only'
export async function deliver(event) {
  const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000)
  const v1 = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')
  return fetch(app + '/api/webhooks/stripe', { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${v1}` } })
}
const event = (type, object) => ({ id: 'evt_' + randomUUID(), type, created: Math.floor(Date.now() / 1000), data: { object } })
const json = (res, data) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(data)) }

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:3199')
  let raw = ''; for await (const c of req) raw += c
  const body = new URLSearchParams(raw)
  if (url.pathname.startsWith('/v1/')) calls.push({ method: req.method, path: url.pathname, body: Object.fromEntries(body) })
  if (url.pathname.startsWith('/meta/')) { ads.push({ path: url.pathname, ...JSON.parse(raw) }); return json(res, { events_received: 1 }) }
  // A stand-in for Google and Apple. The local auth server really exchanges the code and reads the profile; the test decides who signs in.
  if (url.pathname === '/id/protocol/openid-connect/token') return json(res, { access_token: body.get('code'), token_type: 'bearer', expires_in: 300 })
  if (url.pathname === '/id/protocol/openid-connect/userinfo') { const email = Buffer.from(req.headers.authorization.slice(7), 'base64url').toString(); return json(res, { sub: 'id-' + email, name: 'Test Person', email, email_verified: true }) }
  if (url.pathname === '/ads') return json(res, ads)
  if (url.pathname === '/calls') return json(res, calls)
  if (url.pathname === '/v1/prices') { const key = url.searchParams.get('lookup_keys[0]'); return json(res, { object: 'list', data: [{ id: 'price_' + key, lookup_key: key }] }) }
  if (url.pathname === '/v1/checkout/sessions') {
    const id = 'cs_' + randomUUID()
    sessions.set(id, body)
    return json(res, { id, url: 'http://127.0.0.1:3199/pay?id=' + id })
  }
  if (url.pathname === '/v1/billing_portal/sessions') return json(res, { id: 'bps_1', url: 'http://127.0.0.1:3199/portal' })
  if (url.pathname.startsWith('/v1/subscriptions/')) return json(res, { id: url.pathname.split('/').pop(), status: 'canceled' })
  if (url.pathname === '/pay' || url.pathname === '/portal') { res.setHeader('content-type', 'text/html'); return res.end(`<h1>Stand-in ${url.pathname.slice(1)}</h1><a href="/paid?id=${url.searchParams.get('id')}">Pay</a>`) }
  if (url.pathname === '/paid') {
    const pick = (k) => Object.fromEntries([...s].filter(([n]) => n.startsWith(k + '[')).map(([n, v]) => [n.slice(k.length + 1, -1), v]))
    const s = sessions.get(url.searchParams.get('id')), user = s.get('client_reference_id'), customer = s.get('customer') ?? 'cus_' + user
    const plan = s.get('line_items[0][price]').replace('price_timelyscreen_', '')
    if (s.get('mode') === 'subscription') await deliver(event('customer.subscription.created', { id: 'sub_' + user, customer, status: s.get('subscription_data[trial_period_days]') ? 'trialing' : 'active', metadata: { user_id: user }, cancel_at_period_end: false, cancel_at: null, items: { data: [{ price: { lookup_key: 'timelyscreen_' + plan }, current_period_end: Math.floor(Date.now() / 1000) + 86400 * (s.get('subscription_data[trial_period_days]') ?? 30) }] } }))
    await deliver(event('checkout.session.completed', { id: url.searchParams.get('id'), mode: s.get('mode'), customer, client_reference_id: user, payment_status: s.get('subscription_data[trial_period_days]') ? 'no_payment_required' : 'paid', metadata: pick('metadata'), amount_total: 2000, currency: 'cad', customer_details: { email: s.get('customer_email'), address: { country: 'US' } }, payment_intent: s.get('mode') === 'payment' ? 'pi_' + user : null }))
    res.writeHead(303, { location: s.get('success_url') }); return res.end()
  }
  res.writeHead(404).end('{}')
}).listen(3199, '0.0.0.0') // the auth server reaches it from its container
