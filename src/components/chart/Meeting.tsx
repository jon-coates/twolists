'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Character } from '@/lib/character'
import Cast, { type CastHandle } from '../character/Cast'
import type { ActorState, Mood } from '../character/engine'

const NEAR = 85 // close enough to celebrate

// The score as two bars that slide over each other. Each bar is one person; the share of it that
// has gone green is the score, so 74% green means 74%. The two of them stand on their own bars, so
// the more they agree, the closer together they end up.
export default function Meeting({
  score,
  names,
  characters,
  reveal = false,
  lifting = false,
  compact = false,
}: {
  score: number
  names: [string, string]
  characters: [Character, Character]
  reveal?: boolean // start apart and come together
  lifting?: boolean // the first person is moving something in their list
  compact?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [shown, setShown] = useState(reveal ? 0 : score)
  const s = shown / 100

  useEffect(() => {
    const el = box.current!
    const watch = new ResizeObserver(() => setWidth(el.clientWidth))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  // With `reveal`, they cover their eyes until the 3D has loaded and the bars are in view, then
  // come together
  const cast = useRef<CastHandle>(null)
  const [loaded, setLoaded] = useState(false)
  const [seen, setSeen] = useState(false)
  const [settled, setSettled] = useState(!reveal)
  useEffect(() => {
    if (!reveal) return
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.5 })
    watch.observe(box.current!)
    const late = setTimeout(() => setLoaded(true), 3500) // slow connection: don't hold up the result
    return () => {
      watch.disconnect()
      clearTimeout(late)
    }
  }, [reveal])
  useEffect(() => {
    if (!reveal) return setShown(score)
    if (!loaded || !seen) return
    const timers = [
      setTimeout(() => setShown(score), 1300),
      setTimeout(() => {
        setSettled(true)
        greet(score)
      }, 2700),
    ]
    return () => timers.forEach(clearTimeout)
  }, [score, reveal, loaded, seen])

  const greet = (at: number) => {
    const c = cast.current
    if (at >= NEAR) {
      c?.play(0, 'highfive', 'clap')
      c?.play(1, 'highfive', 'clap')
      setTimeout(() => c?.burst('confetti'), 350)
    } else if (at >= 60) {
      c?.play(0, 'clap', 'nod')
      c?.play(1, 'clap')
      c?.burst('heart', 6)
    } else {
      c?.play(0, 'wave')
      c?.play(1, 'wave')
    }
  }

  // Changing the order gets a reaction once things have settled: pleased to be closer, or not
  const last = useRef(score)
  useEffect(() => {
    if (reveal || lifting) return
    const t = setTimeout(() => {
      const change = score - last.current
      const was = last.current
      last.current = score
      if (change === 0) return
      if (score >= NEAR && was < NEAR) return greet(score)
      if (change > 0) {
        cast.current?.play(0, 'hop', 'nod')
        cast.current?.play(1, change >= 20 ? 'clap' : 'wave')
        cast.current?.burst('heart', Math.min(7, 1 + Math.round(change / 8)))
      } else {
        cast.current?.play(1, 'aw')
        cast.current?.play(0, 'look')
      }
    }, 650)
    return () => clearTimeout(t)
  }, [score, reveal, lifting])

  // When they're a way apart, they take turns to talk
  const chatting = settled && !lifting && shown < 60
  const [speaker, setSpeaker] = useState<0 | 1>(0)
  useEffect(() => {
    if (!chatting) return
    const t = setInterval(() => setSpeaker((s) => (s === 0 ? 1 : 0)), 4200)
    return () => clearInterval(t)
  }, [chatting])

  const actors = useMemo<ActorState[]>(() => {
    const bar = width / 2
    const apart = Math.max(((1 - s) * bar) / 2, compact ? 40 : 58)
    const near = shown >= NEAR
    const moods: [Mood, Mood] = !settled && shown === 0 ? ['hide', 'hide'] : lifting ? ['carry', 'hear'] : near && settled ? ['dance', 'dance'] : chatting ? (speaker === 0 ? ['talk', 'hear'] : ['hear', 'talk']) : ['idle', 'idle']
    return [
      { character: characters[0], person: 0, x: -apart, face: near ? 0.35 : 0.5, mood: moods[0] },
      { character: characters[1], person: 1, x: apart, face: near ? -0.35 : -0.5, mood: moods[1] },
    ]
  }, [width, s, shown, characters, compact, settled, lifting, chatting, speaker])

  const slide = 'transition-[left,width] duration-[1100ms] ease-out-soft'
  const height = compact ? 'h-14 rounded-[1.1rem]' : 'h-16 rounded-[1.25rem] md:h-24 md:rounded-[1.75rem]'

  return (
    <div>
      <div ref={box} className="relative">
        <Cast ref={cast} onReady={() => setLoaded(true)} hello={reveal ? undefined : { 0: ['wave'], 1: ['wave'] }} actors={actors} tall={2.95} ground={16} className={`relative z-10 -mb-3 w-full ${compact ? 'h-36' : 'h-44 md:h-64'}`} />
        <div className={`relative ${compact ? 'h-14' : 'h-16 md:h-24'}`}>
          <div className={`absolute w-1/2 bg-a ${height} ${slide}`} style={{ left: `${s * 25}%` }} />
          <div className={`absolute w-1/2 bg-b ${height} ${slide}`} style={{ left: `${50 - s * 25}%` }} />
          <div className={`absolute bg-both ${height} ${slide}`} style={{ left: `${50 - s * 25}%`, width: `${s * 50}%` }} />
          <p
            className={`absolute inset-0 grid place-items-center font-display font-bold tracking-[-0.04em] tabular-nums text-on ${compact ? 'text-3xl' : 'text-4xl md:text-6xl'}`}
          >
            <span>
              <Count to={shown} />%<span className="sr-only"> the same order</span>
            </span>
          </p>
        </div>
      </div>
      <div className="relative mt-2 h-6 text-sm font-semibold text-soft" aria-hidden>
        <span className={`absolute max-w-[40%] truncate ${slide}`} style={{ left: `${s * 25}%` }}>{names[0]}</span>
        <span className={`absolute max-w-[40%] truncate transition-[right] duration-[1100ms] ease-out-soft`} style={{ right: `${s * 25}%` }}>{names[1]}</span>
      </div>
    </div>
  )
}

// Counts up or down to a number over about the time the bars take to slide
function Count({ to }: { to: number }) {
  const [n, setN] = useState(to)
  const now = useRef(to)
  useEffect(() => {
    const from = now.current
    if (from === to) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      now.current = to
      setN(to)
      return
    }
    const start = performance.now()
    let frame = 0
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / 800))
      now.current = Math.round(from + (to - from) * (1 - (1 - p) ** 3))
      setN(now.current)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to])
  return <>{n}</>
}
