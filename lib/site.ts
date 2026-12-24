export const siteUrl = () =>
  process.env.SITE_URL ||
  (process.env.VERCEL_ENV === 'preview' ? `https://${process.env.VERCEL_URL}` : process.env.VERCEL ? 'https://timelyscreen.vercel.app' : 'http://localhost:3100')

/** False on the live site until an email provider is connected: strangers would never get their link. */
export const emailReady = () => !process.env.VERCEL || process.env.EMAIL_READY === '1'
