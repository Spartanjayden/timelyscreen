export const siteUrl = () =>
  process.env.SITE_URL ||
  (process.env.VERCEL_ENV === 'preview' ? `https://${process.env.VERCEL_URL}` : process.env.VERCEL ? 'https://timelyscreen.vercel.app' : 'http://localhost:3100')
