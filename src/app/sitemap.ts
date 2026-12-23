import type { MetadataRoute } from 'next'
import { OCCASIONS } from '@/lib/occasions'
import { SITE } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/plan', '/how-it-works', '/example', '/privacy', ...OCCASIONS.map((o) => `/for/${o.slug}`)].map((path) => ({ url: new URL(path, SITE.url).href }))
}
