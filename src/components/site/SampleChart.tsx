import type { Plan } from '@/lib/plan'
import TwoLists from '../chart/TwoLists'

export default function SampleChart({ plan }: { plan: Plan }) {
  return <TwoLists entries={plan.items} orders={plan.ranks as [string[], string[]]} names={[plan.names[0], plan.names[1]]} />
}
