'use client'

import { useEffect, useState } from 'react'
import { GENERAL_IDEAS, occasionFor, type Idea } from '@/lib/occasions'
import { OCCASION_PROP, type PropName } from '@/lib/props'

// Ideas to pick from. The goals we suggest have their own built in; for anything else the general
// ones show until the AI has thought of some that fit. Only the goal is sent.
export function useIdeas(goal: string): { ideas: Idea[]; byAi: boolean; prop?: PropName } {
  const g = goal.trim()
  const occasion = occasionFor(g)
  const built = occasion?.ideas
  const [fetched, setFetched] = useState<{ goal: string; ideas: Idea[]; prop?: PropName } | null>(null)
  const need = g !== '' && !built

  useEffect(() => {
    if (!need) return
    const stop = new AbortController()
    fetch('/api/ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal: g }),
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(25_000)]),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ideas?: Idea[]; prop?: PropName } | null) => data?.ideas?.length && setFetched({ goal: g, ideas: data.ideas, prop: data.prop }))
      .catch(() => {})
    return () => stop.abort()
  }, [g, need])

  if (built) return { ideas: built, byAi: false, prop: OCCASION_PROP[occasion!.slug] }
  if (need && fetched?.goal === g) return { ideas: fetched.ideas, byAi: true, prop: fetched.prop }
  return { ideas: GENERAL_IDEAS, byAi: false }
}
