'use client'

import { useMemo } from 'react'
import { SAM, YOU } from '@/lib/sample'
import Cast from '../character/Cast'
import type { ActorState } from '../character/engine'
import Pair from './Pair'

const BOTH = [YOU, SAM] as const

// The three turns on the home page, acted out on top of the bars
export function Turn({ n }: { n: 0 | 1 | 2 }) {
  const actors = useMemo<ActorState[]>(
    () => [n === 0 ? { character: YOU, person: 0, prop: 'envelope', x: 0, face: 0.2 } : { character: SAM, person: 1, x: 0, face: -0.15, mood: 'carry' }],
    [n],
  )
  const look = '-mb-1 h-28 w-full'
  if (n === 2) return <Pair characters={BOTH} apart={34} moods={['dance', 'dance']} className={look} ground={6} />
  return <Cast actors={actors} tall={2.9} ground={6} className={look} />
}

// One goes first and the other catches up, for the invitation at the end of each page
export const CatchUp = ({ className = '' }: { className?: string }) => (
  <Pair characters={BOTH} apart={66} from={[-90, 420]} hello={{ 0: ['look', 'wave'] }} className={className} />
)

export const Lost = ({ className = '' }: { className?: string }) => (
  <Pair characters={BOTH} moods={['unsure', 'think']} apart={56} className={className} />
)

