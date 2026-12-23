'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cancelFrame, frame, motion } from 'motion/react'
import { closeGap, farGap } from '@/lib/compare'
import { ribbon, ribbonBetween } from './ribbons'

type Entry = { id: string; text: string }

const soft = [0.16, 1, 0.3, 1] as const
export const pillA = 'flex h-full items-center gap-2 rounded-l-2xl bg-a pl-3 pr-2 text-on md:gap-3 md:pl-4'
export const pillB = 'flex h-full items-center gap-2 rounded-r-2xl bg-b pl-2 pr-3 text-on md:gap-3 md:pr-4'
// While another row is lit. Solid colours, a quarter as strong as usual, so nothing shows through.
const fadedA = '!bg-a-faded !text-soft'
const fadedB = '!bg-b-faded !text-soft'
export const pillText = 'line-clamp-2 min-w-0 flex-1 text-[0.8125rem] font-semibold leading-tight [overflow-wrap:anywhere] md:text-[0.9375rem]'
export const pillNumber = 'shrink-0 font-display text-sm font-bold tabular-nums opacity-70 md:text-base w-[1.35em]'

// Both orders side by side, with a ribbon joining each item to itself. Green where the two of you
// agree, and split into your two colours where you don't. `left` can replace the first list (the
// home page swaps in one you can drag).
export default function TwoLists({
  entries,
  orders: [a, b],
  names,
  left,
  row = 'h-13 md:h-13',
  focus = null,
  held = null,
}: {
  entries: Entry[]
  orders: [string[], string[]]
  names: [ReactNode, ReactNode]
  left?: ReactNode
  row?: string
  focus?: string | null // draw attention to one item
  held?: string | null // the one being dragged
}) {
  const uid = useId()
  const n = a.length
  const [over, setOver] = useState<string | null>(null)
  // Only when both lists can fade; one you can drag stays as it is
  const lit = left ? focus : (over ?? focus)
  const text = new Map(entries.map((e) => [e.id, e.text]))
  const [close, far] = [closeGap(n), farGap(n)]
  const faded = (id: string) => lit !== null && lit !== id
  const gapOf = (id: string) => Math.abs(a.indexOf(id) - b.indexOf(id))
  // The thin ones go on top, so you can follow a gap across the green
  const drawn = [...a].sort((x, y) => Number(x === held) - Number(y === held) || gapOf(x) - gapOf(y))

  // The ribbons are drawn from where the pills really are on screen, after each frame's movement,
  // so they stay joined while a row is dragged or sliding into place. React only sets their first
  // shape.
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [first] = useState(() => new Map(a.map((id) => [id, ribbon(a.indexOf(id), b.indexOf(id), n)])))
  const follow = useRef(() => {})
  follow.current = () => {
    const area = svg.current?.getBoundingClientRect()
    if (!area?.height) return
    const side = (id: string, person: 0 | 1) => {
      const r = box.current!.querySelector(`[data-pill="${person}${CSS.escape(id)}"]`)?.getBoundingClientRect()
      return r && ([((r.top - area.top) / area.height) * n, ((r.bottom - area.top) / area.height) * n] as const)
    }
    for (const path of svg.current!.querySelectorAll<SVGPathElement>('path[data-id]')) {
      const [from, to] = [side(path.dataset.id!, 0), side(path.dataset.id!, 1)]
      if (from && to) path.setAttribute('d', ribbonBetween(from, to, n))
    }
  }
  // The lit ribbon is drawn again on top of the rest, and starts out where its pills are now
  useLayoutEffect(() => follow.current(), [lit])
  const places = a.join() + '/' + b.join()
  // Runs from the moment a row is pressed, so the first movement isn't missed, until things settle
  const tracking = useRef({ pressed: false, held: false, until: 0, stop: () => {} })
  const track = () => {
    const on = tracking.current
    on.until = performance.now() + 900
    on.stop()
    const step = () => {
      follow.current()
      if (!on.pressed && !on.held && performance.now() > on.until) on.stop()
    }
    on.stop = () => cancelFrame(step)
    frame.postRender(step, true)
  }
  const press = () => {
    tracking.current.pressed = true
    track()
    const release = () => {
      tracking.current.pressed = false
      tracking.current.until = performance.now() + 900
      removeEventListener('pointerup', release)
      removeEventListener('pointercancel', release)
    }
    addEventListener('pointerup', release)
    addEventListener('pointercancel', release)
  }
  useLayoutEffect(() => {
    tracking.current.held = held !== null
    track()
  }, [places, held])
  useEffect(() => () => tracking.current.stop(), [])
  useEffect(() => {
    const watch = new ResizeObserver(() => follow.current())
    watch.observe(svg.current!)
    return () => watch.disconnect()
  }, [])

  const fill = (id: string) => `url(#${uid}${gapOf(id) <= close ? 'near' : gapOf(id) >= far ? 'far' : 'mid'})`

  const list = (order: string[], person: 0 | 1) => (
    <ol className="min-w-0">
      {order.map((id, i) => (
        <motion.li
          key={id}
          layout="position"
          transition={{ duration: 0.45, ease: soft }}
          onPointerEnter={(e) => {
            if (e.pointerType !== 'mouse') return
            setOver(id)
            // Only worth a tooltip when some of it is cut off
            const words = e.currentTarget.querySelector('[data-words]')!
            e.currentTarget.title = words.scrollHeight > words.clientHeight + 2 ? words.textContent! : ''
          }}
          onPointerLeave={() => setOver(null)}
          onClick={() => setOver(over === id ? null : id)}
          className={row}
          style={{ paddingBlock: 'var(--spacing)' }}
        >
          <div data-pill={`${person}${id}`} className={`transition-colors duration-300 ${person === 0 ? pillA : pillB} ${faded(id) ? (person === 0 ? fadedA : fadedB) : ''}`}>
            {person === 0 && <span className={pillNumber}>{i + 1}</span>}
            <span data-words className={pillText}>{text.get(id)}</span>
            {person === 1 && <span className={pillNumber}>{i + 1}</span>}
          </div>
        </motion.li>
      ))}
    </ol>
  )

  return (
    <div ref={box} onPointerDownCapture={left ? press : undefined} className="grid grid-cols-[minmax(0,1fr)_16%_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_24%_minmax(0,1fr)]">
      <div className="mb-2 flex min-h-8 items-center gap-2 text-sm font-semibold text-soft">{names[0]}</div>
      <div />
      <div className="mb-2 flex min-h-8 items-center justify-end gap-2 text-right text-sm font-semibold text-soft">{names[1]}</div>

      {left ?? list(a, 0)}
      <svg ref={svg} viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" className="-mx-px h-full w-[calc(100%+2px)] overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${uid}near`} gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-a)" />
            <stop offset="0.3" stopColor="var(--color-both)" />
            <stop offset="0.7" stopColor="var(--color-both)" />
            <stop offset="1" stopColor="var(--color-b)" />
          </linearGradient>
          <linearGradient id={`${uid}mid`} gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-a)" />
            <stop offset="0.5" stopColor="var(--color-both)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--color-b)" />
          </linearGradient>
          <linearGradient id={`${uid}far`} gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-a)" />
            <stop offset="0.5" stopColor="var(--color-a)" />
            <stop offset="0.5" stopColor="var(--color-b)" />
            <stop offset="1" stopColor="var(--color-b)" />
          </linearGradient>
        </defs>
        {drawn.map((id) => {
          return (
            // The page's colour goes underneath, so a faded ribbon doesn't show the ones behind it
            <g key={id}>
              <path data-id={id} d={first.get(id)} className={`fill-page transition-[visibility] duration-300 ${faded(id) ? '' : 'invisible'}`} />
              <path data-id={id} d={first.get(id)} fill={fill(id)} className={`transition-opacity duration-300 ${faded(id) ? 'opacity-25' : ''}`} />
            </g>
          )
        })}
        {lit !== null && first.has(lit) && <path key={`lit${lit}`} data-id={lit} d={first.get(lit)} fill={fill(lit)} />}
      </svg>
      {list(b, 1)}
    </div>
  )
}
