import { siteUrl } from '@/lib/site'
export default function robots() {
  return { rules: { userAgent: '*', disallow: ['/dashboard', '/devices', '/account', '/api', '/auth', '/reset'] }, sitemap: siteUrl() + '/sitemap.xml' }
}
