'use client'

import type { Character } from '@/lib/character'
import Pair from './Pair'

// Beside the gaps: whoever ranked the open one higher is talking, and the other's listening
export default function GapTalk({ characters, speaker, thinking, className = '' }: { characters: readonly [Character, Character]; speaker: 0 | 1; thinking: boolean; className?: string }) {
  return <Pair characters={characters} apart={60} moods={thinking ? ['think', 'think'] : speaker === 0 ? ['talk', 'hear'] : ['hear', 'talk']} className={className} />
}
