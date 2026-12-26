export const siteUrl = () =>
  process.env.SITE_URL ||
  (process.env.VERCEL_ENV === 'preview' ? `https://${process.env.VERCEL_URL}` : process.env.VERCEL ? 'https://detoxx.ca' : 'http://localhost:3100')

/** False on the live site until an email provider is connected: strangers would never get their link. */
export const emailReady = () => !process.env.VERCEL || process.env.EMAIL_READY === '1'
/** Vercel Web Analytics. The live site only, so that previews are not counted. */
export const countVisits = process.env.VERCEL_ENV === 'production' || process.env.COUNT_VISITS === '1'
