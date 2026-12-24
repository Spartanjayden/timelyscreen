import type { Metadata } from 'next'
import { brand } from './brand'

/** Title, description, canonical address and link preview for a public page. Setting a preview replaces the one from the layout, so the image is named again. */
export const page = (title: string, description: string, path: string): Metadata => {
  const full = title === brand.title ? title : `${title} · ${brand.name}`
  const images = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: brand.preview }]
  return {
    title, description, alternates: { canonical: path },
    openGraph: { siteName: brand.name, title: full, description, url: path, type: 'website', images },
    twitter: { card: 'summary_large_image', title: full, description, images },
  }
}
