'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { encodeCharacter, type Character } from '@/lib/character'
import type { PropName } from '@/lib/props'
import Cast, { type CastHandle } from '../character/Cast'
import type { Act, ActorState, Mood } from '../character/engine'

// Two people standing side by side. Most scenes are this with different things going on.
export default function Pair({
  characters,
  moods = ['idle', 'idle'],
  props = [],
  mystery = [],
  apart = 58,
  from = [],
  hello,
  tall = 3,
  ground = 8,
  className = '',
  ref,
}: {
  characters: readonly [Character, Character]
  moods?: [Mood, Mood]
  props?: [PropName?, PropName?]
  mystery?: [boolean?, boolean?]
  apart?: number // how far each stands from the middle, in pixels
  from?: [number?, number?]
  hello?: Partial<Record<number, Act[]>>
  tall?: number
  ground?: number
  className?: string
  ref?: React.Ref<CastHandle>
}) {
  const key = [characters.map(encodeCharacter), moods, props, mystery, apart].join()
  const actors = useMemo<ActorState[]>(
    () =>
      ([0, 1] as const).map((p) => ({
        character: characters[p],
        person: p,
        mystery: mystery[p],
        x: p === 0 ? -apart : apart,
        from: from[p],
        face: p === 0 ? 0.32 : -0.32,
        mood: moods[p],
        prop: props[p],
      })),
    // The key says everything that can change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  )
  return <Cast ref={ref} actors={actors} tall={tall} ground={ground} hello={hello} className={className} />
}

// Two people throwing something back and forth, for as long as they're on screen
export function Tossing({ characters, prop, className = '', apart = 74 }: { characters: readonly [Character, Character]; prop: PropName; className?: string; apart?: number }) {
  const cast = useRef<CastHandle>(null)
  const [holder, setHolder] = useState<0 | 1 | null>(0)
  useEffect(() => {
    if (holder === null) return
    const other = (1 - holder) as 0 | 1
    const t = setTimeout(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return
      setHolder(null)
      cast.current?.toss(holder, other, prop, () => setHolder(other))
    }, 3400)
    return () => clearTimeout(t)
  }, [holder, prop])
  return <Pair ref={cast} characters={characters} apart={apart} props={[holder === 0 ? prop : undefined, holder === 1 ? prop : undefined]} tall={3.5} hello={{ 1: ['wave'] }} className={className} />
}
