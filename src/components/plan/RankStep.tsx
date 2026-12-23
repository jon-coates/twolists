'use client'

import { useRef, useState } from 'react'
import type { Character } from '@/lib/character'
import type { Item, Person } from '@/lib/plan'
import type { CastHandle } from '../character/Cast'
import DragList from '../chart/DragList'
import Pair from '../scenes/Pair'

// Shuffled to start with, so nobody is nudged by the order things were typed in
export function shuffle<T>(list: T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

type Props = { items: Item[]; order: string[]; onOrder: (order: string[]) => void; person: Person; characters: [Character, Character]; locking: boolean }

// The numbers stay put on the left and the priorities move past them. The two of them stand on top
// of the list: the one ranking lifts things as you do, and the other covers their eyes.
export default function RankStep({ items, order, onOrder, person, characters, locking }: Props) {
  const row = 'h-16'
  const cast = useRef<CastHandle>(null)
  const [held, setHeld] = useState(false)
  const before = useRef(order)
  const lifts = useRef(0)
  const other = (1 - person) as Person

  const react = (was: string[], now: string[]) => {
    if (was[0] !== now[0]) {
      cast.current?.play(person, 'clap')
      cast.current?.burst('sparkle', 8)
    } else if (was.join() !== now.join()) cast.current?.play(person, 'nod')
  }
  const hold = (on: boolean) => {
    setHeld(on)
    if (on) {
      before.current = order
      // Now and then the other one can't resist, and gets a look for it
      if (++lifts.current % 3 === 2) {
        cast.current?.play(other, 'peek')
        setTimeout(() => cast.current?.play(person, 'shake'), 900)
      }
    } else react(before.current, latest.current)
  }
  const latest = useRef(order)
  latest.current = order

  const mine = locking ? 'idle' : held ? 'carry' : 'idle'
  const theirs = locking ? 'cheer' : 'hide'
  return (
    <div>
      <div className="flex items-end justify-between gap-4 pl-10">
        <p className="mb-2 text-sm font-semibold text-soft">Most important</p>
        <Pair
          ref={cast}
          characters={characters}
          apart={40}
          tall={2.9}
          moods={person === 0 ? [mine, theirs] : [theirs, mine]}
          props={person === 0 ? [locking ? 'padlock' : undefined] : [undefined, locking ? 'padlock' : undefined]}
          className="-mb-1 h-28 w-44 shrink-0"
        />
      </div>
      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)]">
        <div aria-hidden>
          {order.map((_, i) => (
            <div key={i} className={`${row} flex items-center font-display text-2xl font-bold tabular-nums tracking-tight`}>{i + 1}</div>
          ))}
        </div>
        <DragList
          entries={items}
          order={order}
          onOrder={(next) => {
            if (!held) react(order, next)
            onOrder(next)
          }}
          onHold={hold}
          person={person}
          row={row}
        />
      </div>
      <p className="mt-2 pl-10 text-sm font-semibold text-soft">Least important</p>
    </div>
  )
}
