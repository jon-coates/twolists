'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { decodePlan, stageOf, type Plan } from '@/lib/plan'
import Logo from '../site/Logo'
import { Lost } from '../scenes/Moments'
import Results from '../results/Results'
import Partner from './Partner'
import Creator from './Creator'
import Setup from './Setup'
import { Frame, linkFor } from './Frame'
import { Button, Screen } from './ui'

type View = { kind: 'loading' } | { kind: 'broken' } | { kind: 'setup' } | { kind: 'plan'; plan: Plan; id: string; fresh?: boolean }

// The link's #fragment is the whole plan, so it decides what to show: no fragment starts a new
// plan, and otherwise it's whoever's turn is next.
export default function PlanApp() {
  const [view, setView] = useState<View>({ kind: 'loading' })

  useEffect(() => {
    const load = async () => {
      if (!location.hash) return setView({ kind: 'setup' })
      const plan = await decodePlan(location.hash)
      setView(plan ? { kind: 'plan', plan, id: location.hash.slice(-24) } : { kind: 'broken' })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    load()
    addEventListener('hashchange', load)
    return () => removeEventListener('hashchange', load)
  }, [])

  const startOver = () => {
    history.pushState(null, '', '/plan')
    setView({ kind: 'setup' })
  }

  // The first person has locked in, so there are results. They go in this tab's address, so a
  // reload doesn't lose them.
  const finish = async (plan: Plan) => {
    history.replaceState(null, '', await linkFor(plan))
    setView({ kind: 'plan', plan, id: 'done', fresh: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <MotionConfig reducedMotion="user">
      <header className="wrap flex h-20 items-center justify-between gap-6 md:h-24">
        <Link href="/" aria-label="Two Lists, home" className="rounded-lg"><Logo /></Link>
        {view.kind === 'plan' && <button type="button" onClick={startOver} className="link min-h-11 text-[0.9688rem] font-semibold text-soft">Start a new one</button>}
      </header>
      <main className="pb-28 md:pb-40">
        <noscript><p className="wrap text-lg">Two Lists runs in your browser, so it needs JavaScript turned on.</p></noscript>
        {view.kind === 'setup' && <Setup />}
        {view.kind === 'plan' && stageOf(view.plan) === 'partner' && <Partner key={view.id} plan={view.plan} id={view.id} />}
        {view.kind === 'plan' && stageOf(view.plan) === 'creator' && <Creator key={view.id} plan={view.plan} id={view.id} onDone={finish} />}
        {view.kind === 'plan' && stageOf(view.plan) === 'results' && <Results key={view.id} plan={view.plan} fresh={view.fresh} live onStartOver={startOver} />}
        {view.kind === 'broken' && (
          <Frame>
            <Screen
              title="That link is missing something"
              lead="It was probably cut short when it was copied. Ask for it to be sent again, or start a new one."
              actions={<Button onClick={startOver}>Start a new one</Button>}
            >
              <Lost className="h-44 w-full max-w-80" />
            </Screen>
          </Frame>
        )}
      </main>
    </MotionConfig>
  )
}
