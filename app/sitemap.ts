import { articles } from '@/lib/articles'
import { siteUrl } from '@/lib/site'
export default function sitemap() {
  return ['', '/pricing', '/start', '/demo', '/security', '/guides', '/support', '/terms', '/privacy', ...articles.map((a) => '/guides/' + a.slug)].map((p) => ({ url: siteUrl() + p }))
}
