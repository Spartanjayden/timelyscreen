'use client'
import { useEffect } from 'react'
import { internal } from '@/lib/internal'

/** Public pages only. Never sign-in, help, devices or an account. */
const counted = (path: string) => /^\/(demo|start|signup|pricing|security|privacy|terms|guides(\/[\w-]+)?)?$/.test(path)
/** Vercel's script also reads the page before this one, which could be a device, or hold more than an ad's own labels. */
function came() {
  if (!document.referrer) return true
  const from = new URL(document.referrer)
  return from.origin !== location.origin || (counted(from.pathname) && [...from.searchParams.keys()].every((k) => /^(utm_\w+|fbclid|plan)$/.test(k)))
}
/** Counts visits with Vercel Web Analytics: the page address alone, without anything after “?”. No cookies. */
export function Count() {
  useEffect(() => {
    if (internal() || !counted(location.pathname) || !came()) return
    const w = window as unknown as { va?: (...a: unknown[]) => void; vaq?: unknown[][] }
    if (w.va) return
    w.va = (...a) => { (w.vaq ??= []).push(a) }
    // Runs before each report, so moving on to a private page without a reload is never counted either.
    w.va('beforeSend', (e: { url: string }) => {
      const at = new URL(e.url)
      return counted(at.pathname) ? { ...e, url: at.origin + at.pathname } : null
    })
    document.head.append(Object.assign(document.createElement('script'), { defer: true, src: '/_vercel/insights/script.js' }))
  }, [])
  return null
}
