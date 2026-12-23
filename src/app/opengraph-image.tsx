import { ogCard, ogSize } from '@/og/card'
import { SITE } from '@/lib/site'

export const size = ogSize
export const contentType = 'image/png'
export const alt = 'Two Lists: rank what matters, see where you meet'

export default function Image() {
  return ogCard(SITE.tagline.replace('. ', '.\n'))
}
