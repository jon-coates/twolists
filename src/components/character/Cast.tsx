'use client'

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import type { PropName } from '@/lib/props'
import type { Act, ActorState, Stage } from './engine'
import type { Bit } from './props'

export type CastHandle = {
  play: (i: number, ...acts: Act[]) => void
  emit: (kind: Bit, i: number) => void
  burst: (kind: 'confetti' | 'heart' | 'sparkle', count?: number) => void
  toss: (from: number, to: number, prop: PropName, done: () => void) => void
}

// A canvas with characters standing on it. It fades in once the 3D has loaded. Where WebGL isn't
// available it stays empty, so nothing on a page may depend on it being there.
export default function Cast({
  actors,
  tall = 2.9,
  ground = 10,
  turn = false,
  hello,
  onReady,
  label,
  className = '',
  ref,
}: {
  actors: ActorState[]
  tall?: number
  ground?: number
  turn?: boolean
  hello?: Partial<Record<number, Act[]>> // what each does when they first appear
  onReady?: () => void // the 3D has loaded, or isn't going to
  label?: string // what a screen reader hears; leave out where it's decoration
  className?: string
  ref?: Ref<CastHandle>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const latest = useRef(actors)
  const first = useRef({ hello, onReady })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    latest.current = actors
    stage.current?.set(actors)
  }, [actors])

  useEffect(() => {
    let gone = false
    import('./engine')
      .then(({ Stage }) => {
        if (gone || !canvas.current) return
        stage.current = new Stage(canvas.current, { tall, ground, turn })
        stage.current.set(latest.current)
        setReady(true)
        for (const [i, acts] of Object.entries(first.current.hello ?? {})) stage.current.play(Number(i), ...acts!)
        first.current.onReady?.()
      })
      .catch(() => !gone && first.current.onReady?.()) // no WebGL
    return () => {
      gone = true
      stage.current?.dispose()
      stage.current = null
    }
  }, [tall, ground, turn])

  useImperativeHandle(
    ref,
    () => ({
      play: (i, ...acts) => stage.current?.play(i, ...acts),
      emit: (kind, i) => stage.current?.rise(kind, i),
      burst: (kind, count) => stage.current?.burst(kind, count),
      toss: (from, to, prop, done) => (stage.current ? stage.current.toss(from, to, prop, done) : done()),
    }),
    [],
  )

  return (
    <canvas
      ref={canvas}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  )
}
