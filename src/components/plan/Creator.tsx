'use client'

import { useState } from 'react'
import type { Character } from '@/lib/character'
import { characterOf, type Plan } from '@/lib/plan'
import Pair from '../scenes/Pair'
import { Goal } from './Goal'
import RankStep, { shuffle } from './RankStep'
import { sortIntoAreas } from './lockIn'
import { Button, Screen, useDraft } from './ui'
import { Frame } from './Frame'

// Back to the first person, to rank the finished list
export default function Creator({ plan, id, onDone }: { plan: Plan; id: string; onDone: (plan: Plan) => void }) {
  const [a, b] = plan.names
  const [d, setDraft] = useDraft(`twolists:${id}`, { at: 0, order: shuffle(plan.items.map((i) => i.id)) })
  const [busy, setBusy] = useState(false)
  const added = plan.items.filter((i) => i.by === 1)
  const faces: [Character, Character] = [characterOf(plan, 0), characterOf(plan, 1)]

  const lock = async () => {
    setBusy(true)
    onDone({ ...plan, items: await sortIntoAreas(plan.items), ranks: [d.order, plan.ranks[1]] })
  }

  return (
    <Frame step={2} names={plan.names}>
      {d.at === 0 ? (
        <Screen title={`Welcome back, ${a}. ${b} is locked in.`} lead="Rank the list yourself and you’ll both see how your orders compare." actions={<Button onClick={() => setDraft((o) => ({ ...o, at: 1 }))}>Rank the list</Button>}>
          <Pair characters={faces} apart={66} from={[undefined, 250]} props={[undefined, 'padlock']} hello={{ 0: ['look', 'clap'], 1: ['hop', 'wave'] }} className="h-48 w-full max-w-80" />
          {added.length > 0 ? (
            <div className="mt-6">
              <p className="mb-3 text-sm font-semibold text-soft">{b} added {added.length === 1 ? 'this' : 'these'}</p>
              <ul className="flex flex-wrap gap-2">
                {added.map((i) => <li key={i.id} className="rounded-2xl bg-b px-4 py-2 font-semibold text-on [overflow-wrap:anywhere]">{i.text}</li>)}
              </ul>
            </div>
          ) : (
            <p className="mt-6 text-soft">{b} was happy with your list and didn’t add anything.</p>
          )}
        </Screen>
      ) : (
        <Screen title="Put them in your order" lead={`It starts out shuffled. Drag what matters most to the top. ${b}’s order stays hidden until you lock yours in.`} onBack={busy ? undefined : () => setDraft((o) => ({ ...o, at: 0 }))}
          actions={<Button onClick={lock} disabled={busy}>{busy ? 'Locking it in…' : 'Lock it in and see'}</Button>}
        >
          <Goal goal={plan.goal} />
          <RankStep items={plan.items} order={d.order} onOrder={(order) => setDraft((o) => ({ ...o, order }))} person={0} characters={faces} locking={busy} />
        </Screen>
      )}
    </Frame>
  )
}
