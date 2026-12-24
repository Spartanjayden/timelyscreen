/** Splits a remaining duration for display. Rounds up so it never shows zero early. */
export function remaining(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 }
}
export const dayCount = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
export const longDate = (t: string | number) =>
  new Date(t).toLocaleString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })
export const shortDate = (t: string | number) =>
  new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })

/** Accepts a pasted address or bare domain and returns its hostname, or null. */
export function hostname(input: string) {
  try {
    const raw = input.trim()
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : 'https://' + raw)
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null
    if (!/^([a-z0-9-]+\.)+[a-z0-9-]{2,}$/.test(u.hostname) || /^[\d.]+$/.test(u.hostname)) return null
    return u.hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}
/** Only same-site paths may follow a sign-in. */
export const safePath = (p: unknown, fallback = '/dashboard') =>
  typeof p === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(p) ? p : fallback
