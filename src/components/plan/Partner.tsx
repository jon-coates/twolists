'use client'

import { useEffect, useRef, useState } from 'react'
import { characterFromName, encodeCharacter, type Character } from '@/lib/character'
import { LIMITS, characterOf, type Item, type Plan } from '@/lib/plan'
import type { CastHandle } from '../character/Cast'
import Pair from '../scenes/Pair'
import AddItems from './AddItems'
import Maker from './Maker'
import RankStep, { shuffle } from './RankStep'
import SendLink from './SendLink'
import { Goal } from './Goal'
import { sortIntoAreas } from './lockIn'
import { Button, Screen, useDraft } from './ui'
import { Frame, linkFor } from './Frame'

type Draft = { at: number; character: Character | null; items: Item[]; order: string[] }

// The second person: meet the plan, make a character, add what's missing, then rank it all
export default function Partner({ plan, id }: { plan: Plan; id: string }) {
  const [a, b] = plan.names
  const [d, setDraft] = useDraft<Draft>(`twolists:${id}`, { at: 0, character: null, items: plan.items, order: [] })
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }))
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const mine = d.character ?? characterFromName(b)
  const theirs = characterOf(plan, 0)

  const pair: [Character, Character] = [theirs, mine]

  // The first person walks in with the list and wakes them up
  const cast = useRef<CastHandle>(null)
  const [awake, setAwake] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => {
      setAwake(true)
      cast.current?.emit('bang', 1)
      cast.current?.play(1, 'gasp', 'wave')
    }, 3200)
    return () => clearTimeout(t)
  }, [])

  // Ranking keeps whatever order they'd already made if they go back to add something
  const startRanking = () => {
    const ids = d.items.map((i) => i.id)
    const kept = d.order.filter((x) => ids.includes(x))
    const added = shuffle(ids.filter((x) => !kept.includes(x)))
    set({ order: [...added, ...kept], at: 3 })
  }

  const lock = async () => {
    setBusy(true)
    set({ items: await sortIntoAreas(d.items), at: 4 })
    setBusy(false)
  }

  useEffect(() => {
    if (d.at !== 4) return
    linkFor({ ...plan, items: d.items, ranks: [null, d.order], avatars: [plan.avatars[0], d.character ? encodeCharacter(d.character) : null] }).then(setLink)
  }, [d, plan])

  return (
    <Frame step={d.at === 4 ? 2 : 1} names={plan.names} wide={d.at === 1}>
      {d.at === 0 && (
        <Screen
          title={`Hi ${b}. ${a} wants to know what matters to you.`}
          lead={
            <>
              <p>{a} has started a list of priorities for the two of you. Add anything that’s missing, then put the whole list in your own order.</p>
              <p className="mt-3">{a} hasn’t ranked it yet and won’t see your order until they have.</p>
            </>
          }
          actions={<Button onClick={() => set({ at: 1 })}>I’m {b}, let’s go</Button>}
        >
          <Pair ref={cast} characters={pair} mystery={[false, true]} apart={66} from={[-250]} moods={['idle', awake ? 'idle' : 'sleep']} props={['list']} hello={{ 0: ['hop', 'wave'] }} className="h-48 w-full max-w-80" />
          <Goal goal={plan.goal} />
        </Screen>
      )}
      {d.at === 1 && (
        <Screen title={`This is you, ${b}`} lead="Change anything you like, or keep this one." onBack={() => set({ at: 0 })} actions={<Button onClick={() => set({ character: mine, at: 2 })}>That’s me</Button>}>
          <Maker value={mine} onChange={(character) => set({ character })} person={1} />
        </Screen>
      )}
      {d.at === 2 && (
        <Screen title="What would you add?" lead="Put in anything you care about that isn’t here yet. You’ll rank it all next." onBack={() => set({ at: 1 })}
          actions={
            <>
              <Button disabled={d.items.length < LIMITS.minItems} onClick={startRanking}>Rank the list</Button>
              {d.items.length < LIMITS.minItems && <p className="text-sm text-quiet">You need at least {LIMITS.minItems} to rank.</p>}
            </>
          }
        >
          <AddItems items={d.items} onChange={(items) => set({ items })} by={1} names={plan.names} goal={plan.goal} character={mine} />
        </Screen>
      )}
      {d.at === 3 && (
        <Screen title="Put them in your order" lead="It starts out shuffled. Drag what matters most to the top, and go with your gut." onBack={busy ? undefined : () => set({ at: 2 })}
          actions={<Button onClick={lock} disabled={busy}>{busy ? 'Locking it in…' : 'Lock in my order'}</Button>}
        >
          <Goal goal={plan.goal} />
          <RankStep items={d.items} order={d.order} onOrder={(order) => set({ order })} person={1} characters={pair} locking={busy} />
        </Screen>
      )}
      {d.at === 4 && (
        <Screen title={`Locked in. Back to ${a}.`} lead={`Send ${a} this link so they can rank the list too. Then you’ll both see where you meet.`} onBack={() => set({ at: 3 })}>
          {link && <SendLink link={link} to={a} from={1} characters={pair} message="I’ve put our priorities in order. Your turn:" />}
        </Screen>
      )}
    </Frame>
  )
}
