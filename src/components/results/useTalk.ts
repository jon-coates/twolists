'use client'

import { useState } from 'react'
import type { Comparison } from '@/lib/compare'
import type { Plan } from '@/lib/plan'

type Answer = { gaps: { question: string; middle: string }[]; draft: string }
export type Talk = Partial<Answer> & { state: 'idle' | 'busy' | 'failed'; ask: () => Promise<Answer | null> }

// Asks the AI for questions, middle ground and a draft decision, once, when someone wants it. No
// names are sent: it writes {A} and {B}, and they're put back here.
export function useTalk(plan: Plan, c: Comparison | null): Talk {
  const [state, setState] = useState<Talk['state']>('idle')
  const [answer, setAnswer] = useState<Answer | null>(null)

  const ask = async () => {
    if (answer || !c || state === 'busy') return answer
    setState('busy')
    try {
      const res = await fetch('/api/talk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: plan.goal,
          shared: [...c.sharedTop, ...c.aligned].slice(0, 5).map((r) => r.item.text),
          gaps: c.apart.map((r) => ({ text: r.item.text, a: r.a, b: r.b })),
        }),
        signal: AbortSignal.timeout(25_000),
      })
      if (!res.ok) throw new Error()
      const raw = (await res.json()) as Answer
      const named = (s: string) => s.replaceAll('{A}', plan.names[0]).replaceAll('{B}', plan.names[1])
      const next = { gaps: raw.gaps.map((g) => ({ question: named(g.question), middle: named(g.middle) })), draft: named(raw.draft) }
      setAnswer(next)
      setState('idle')
      return next
    } catch {
      setState('failed')
      return null
    }
  }
  return { ...answer, state, ask }
}
