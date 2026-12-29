'use client'
import { useEffect } from 'react'
import { internal } from '@/lib/internal'

type Fbq = { (...a: unknown[]): void; callMethod?: (...a: unknown[]) => void; queue: unknown[][]; loaded: boolean; version: string; push: Fbq }
/** Meta's script also reads the page before this one, which could be a device or a request for help. */
function came() {
  if (!document.referrer) return true
  const from = new URL(document.referrer)
  return from.origin !== location.origin || (!from.search && ['/', '/pricing', '/demo', '/start', '/signup'].includes(from.pathname))
}
/**
 * One visit, reported by the browser and by our server under the same id, so that Meta counts it once.
 * The browser half is skipped on pages with answers or an email, and when this address or the last one
 * holds more than an ad's own labels.
 */
export function Visit({ pixel, page }: { pixel: string | null; page: string }) {
  useEffect(() => {
    if (internal()) return
    const id = crypto.randomUUID(), query = new URLSearchParams(location.search), prices = page === '/pricing'
    if (pixel && came() && [...query.keys()].every((k) => /^(utm_\w+|fbclid|plan)$/.test(k))) {
      const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq }
      if (!w.fbq) {
        const q = ((...a: unknown[]) => { if (q.callMethod) q.callMethod(...a); else q.queue.push(a) }) as Fbq
        q.queue = []; q.loaded = true; q.version = '2.0'; q.push = q; w.fbq = w._fbq = q
        document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://connect.facebook.net/en_US/fbevents.js' }))
      }
      w.fbq('set', 'autoConfig', false, pixel) // no automatic reports of buttons, forms or page details
      w.fbq('init', pixel)
      w.fbq('track', 'PageView', {}, { eventID: id })
      if (prices) w.fbq('track', 'ViewContent', { content_name: 'pricing' }, { eventID: id + '-prices' })
    }
    // Meta's script sets its cookie first, so that both halves carry it.
    const t = setTimeout(() => {
      void fetch('/api/visit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ page, id, click: query.get('fbclid') ?? undefined }) }).catch(() => {})
    }, pixel ? 1500 : 0)
    return () => clearTimeout(t)
  }, [pixel, page])
  return null
}
