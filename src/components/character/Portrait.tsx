'use client'

import { useEffect, useState } from 'react'
import { encodeCharacter, type Character } from '@/lib/character'
import type { Person } from '@/lib/plan'
import type { Shot } from './engine'

// A still of someone's head in a circle of their colour. The circle stands in until it's drawn.
export default function Portrait({
  character,
  person,
  size = 32,
  shot = 'head',
  plain = false,
  className = '',
}: {
  character: Character
  person: Person
  size?: number
  shot?: Shot
  plain?: boolean // no circle behind
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  const code = encodeCharacter(character)

  useEffect(() => {
    let cancel = () => {}
    let gone = false
    import('./engine')
      .then(({ requestPortrait }) => {
        if (!gone) cancel = requestPortrait(character, person, shot, size * 2, setUrl)
      })
      .catch(() => {})
    return () => {
      gone = true
      cancel()
    }
    // The code says everything about the character
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, person, shot, size])

  return (
    <span
      aria-hidden
      className={`relative inline-block shrink-0 overflow-hidden ${plain ? '' : `rounded-full ${person === 0 ? 'bg-a-soft' : 'bg-b-soft'}`} ${className}`}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn in the browser, so there's no file to optimise */}
      {url && <img src={url} alt="" className="absolute inset-0 size-full object-contain" />}
    </span>
  )
}
