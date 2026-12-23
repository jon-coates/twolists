import type { Metadata } from 'next'
import PlanApp from '@/components/plan/PlanApp'

export const metadata: Metadata = {
  title: 'Your two lists',
  description: 'Put the same priorities in order, on your own, then see where you meet.',
  alternates: { canonical: '/plan' },
}

export default function PlanPage() {
  return <PlanApp />
}
