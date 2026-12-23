import { OCCASIONS } from '@/lib/occasions'
import { ogCard, ogSize } from '@/og/card'

export const size = ogSize
export const contentType = 'image/png'
export const alt = 'Two Lists: rank what matters, see where you meet'
export const generateStaticParams = () => OCCASIONS.map(({ slug }) => ({ slug }))

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return ogCard(OCCASIONS.find((o) => o.slug === slug)?.title ?? 'Two Lists')
}
