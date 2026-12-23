'use client'

import { useId, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { closeGap, farGap } from '@/lib/compare'
import { ribbon } from './ribbons'

type Entry = { id: string; text: string }

const soft = [0.16, 1, 0.3, 1] as const
export const pillA = 'flex h-full items-center gap-2 rounded-l-2xl bg-a pl-3 pr-2 text-on md:gap-3 md:pl-4'
export const pillB = 'flex h-full items-center gap-2 rounded-r-2xl bg-b pl-2 pr-3 text-on md:gap-3 md:pr-4'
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
}: {
  entries: Entry[]
  orders: [string[], string[]]
  names: [ReactNode, ReactNode]
  left?: ReactNode
  row?: string
  focus?: string | null // draw attention to one item
}) {
  const uid = useId()
  const n = a.length
  const [over, setOver] = useState<string | null>(null)
  const lit = over ?? focus
  const text = new Map(entries.map((e) => [e.id, e.text]))
  const [close, far] = [closeGap(n), farGap(n)]
  const dim = (id: string) => (lit && lit !== id ? 'opacity-25' : '')
  const gapOf = (id: string) => Math.abs(a.indexOf(id) - b.indexOf(id))
  // The thin ones go on top, so you can follow a gap across the green
  const drawn = [...a].sort((x, y) => gapOf(x) - gapOf(y))

  const list = (order: string[], person: 0 | 1) => (
    <ol className="min-w-0">
      {order.map((id, i) => (
        <motion.li
          key={id}
          layout="position"
          transition={{ duration: 0.45, ease: soft }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(id)}
          onPointerLeave={() => setOver(null)}
          onClick={() => setOver(over === id ? null : id)}
          title={text.get(id)}
          className={`${row} transition-opacity duration-300 ${dim(id)}`}
          style={{ paddingBlock: 'calc(var(--spacing) * 1.04)' }}
        >
          <div className={person === 0 ? pillA : pillB}>
            {person === 0 && <span className={pillNumber}>{i + 1}</span>}
            <span className={pillText}>{text.get(id)}</span>
            {person === 1 && <span className={pillNumber}>{i + 1}</span>}
          </div>
        </motion.li>
      ))}
    </ol>
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_16%_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_24%_minmax(0,1fr)]">
      <div className="mb-2 flex min-h-8 items-center gap-2 text-sm font-semibold text-soft">{names[0]}</div>
      <div />
      <div className="mb-2 flex min-h-8 items-center justify-end gap-2 text-right text-sm font-semibold text-soft">{names[1]}</div>

      {left ?? list(a, 0)}
      <svg viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" className="-mx-px h-full w-[calc(100%+2px)]" aria-hidden>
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
          const gap = gapOf(id)
          const d = ribbon(a.indexOf(id), b.indexOf(id), n)
          return (
            <motion.path
              key={id}
              initial={false}
              animate={{ d }}
              transition={{ duration: 0.45, ease: soft }}
              fill={`url(#${uid}${gap <= close ? 'near' : gap >= far ? 'far' : 'mid'})`}
              className={`transition-opacity duration-300 ${dim(id)}`}
            />
          )
        })}
      </svg>
      {list(b, 1)}
    </div>
  )
}
