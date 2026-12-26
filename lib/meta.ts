import 'server-only'
import { createHash } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { siteUrl } from './site'

/**
 * Ad measurement with Meta. Off unless META_PIXEL_ID is set. It knows about visits to five public
 * pages, sign-ups, checkouts and purchases, and nothing else. Never add setup answers, blocked sites,
 * devices, lockdowns, support or anything from a signed-in page: see META_AD_READINESS.md.
 */
export const pixelId = /^\d+$/.test(process.env.META_PIXEL_ID ?? '') ? process.env.META_PIXEL_ID! : null
/** Meta's own script runs only on the first three. The others show answers, an email or a password. */
export const pages = { '/': true, '/pricing': true, '/demo': true, '/start': false, '/signup': false } as const
export type Tracked = keyof typeof pages

// Places where the law asks for a yes first. An unknown country counts as one, and so does Quebec.
const askIn = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH BR'.split(' '))
/** The visitor's own choice wins, then their browser's “do not sell or share” signal, then their country. */
export async function adState(): Promise<'off' | 'ask' | 'yes' | 'no'> {
  if (!pixelId) return 'off'
  const [jar, head] = [await cookies(), await headers()], choice = jar.get('ads')?.value
  if (choice === 'yes' || choice === 'no') return choice
  if (head.get('sec-gpc') === '1') return 'no'
  const country = head.get('x-vercel-ip-country'), quebec = country === 'CA' && [null, 'QC'].includes(head.get('x-vercel-ip-country-region'))
  return !country || askIn.has(country) || quebec ? 'ask' : 'yes'
}
/** In the rest of Canada it is on from the start, at the owner's request, with a notice and a way to turn it off. */
export const adNotice = async () => await adState() === 'yes' && !(await cookies()).get('ads') && (await headers()).get('x-vercel-ip-country') === 'CA'

/** What Meta uses to match an event to a click on an ad. Null when the visitor has not allowed it. */
export type Visitor = { fbp?: string; fbc?: string; ua?: string; ip?: string }
export async function visitor(click?: string): Promise<Visitor | null> {
  if (await adState() !== 'yes') return null
  const [jar, head] = [await cookies(), await headers()]
  const fbc = jar.get('_fbc')?.value ?? (click && `fb.1.${Date.now()}.${click}`)
  const all = { fbp: jar.get('_fbp')?.value, fbc, ua: head.get('user-agent'), ip: head.get('x-real-ip') }
  return Object.fromEntries(Object.entries(all).filter(([, v]) => v && v.length <= 500))
}

const hash = (v: string) => createHash('sha256').update(v.trim().toLowerCase()).digest('hex')
type Event = { id: string; page: string; who: Visitor; email?: string | null; user?: string; country?: string | null; data?: { currency: string; value: number; content_name: string } }
/** Server events. A failure here must never stop a customer, so it is only logged. */
export async function tell(name: 'PageView' | 'ViewContent' | 'Lead' | 'CompleteRegistration' | 'InitiateCheckout' | 'Purchase', e: Event) {
  const token = process.env.META_CAPI_TOKEN
  if (!pixelId || !token) return
  const { who, email, user, country, data } = e
  try {
    const r = await fetch(`${process.env.META_API_BASE || 'https://graph.facebook.com'}/v24.0/${pixelId}/events`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        access_token: token,
        ...(process.env.META_TEST_CODE && { test_event_code: process.env.META_TEST_CODE }),
        data: [{
          event_name: name, event_id: e.id, event_time: Math.floor(Date.now() / 1000), action_source: 'website', event_source_url: siteUrl() + e.page,
          user_data: {
            fbp: who.fbp, fbc: who.fbc, client_user_agent: who.ua, client_ip_address: who.ip,
            ...(email && { em: [hash(email)] }), ...(user && { external_id: [hash(user)] }), ...(country && { country: [hash(country)] }),
          },
          custom_data: data,
        }],
      }),
    })
    if (!r.ok) console.error('ad event refused', name, r.status)
  } catch { console.error('ad event not sent', name) }
}
