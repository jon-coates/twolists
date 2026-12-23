'use client'

import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Reorder, useDragControls } from 'motion/react'

type Entry = { id: string; text: string }

export function moveItem(order: string[], from: number, to: number): string[] {
  if (to < 0 || to >= order.length) return order
  const next = [...order]
  const [id] = next.splice(from, 1)
  next.splice(to, 0, id)
  return next
}

// A list to put in order. The grip drags; it's also a button, so the up and down arrow keys move
// the row from there. `compact` is the slimmer half-width version on the home page.
export default function DragList({
  entries,
  order,
  onOrder,
  person,
  row,
  onHold,
  compact = false,
}: {
  entries: Entry[]
  order: string[]
  onOrder: (order: string[]) => void
  person: 0 | 1
  row: string
  onHold?: (held: boolean, id: string) => void // picked up or put down
  compact?: boolean
}) {
  const text = new Map(entries.map((e) => [e.id, e.text]))
  const [said, setSaid] = useState('')

  const move = (from: number, to: number) => {
    const next = moveItem(order, from, to)
    if (next === order) return
    onOrder(next)
    setSaid(`${text.get(order[from])}, now number ${to + 1} of ${order.length}`)
  }

  return (
    <>
      <Reorder.Group axis="y" values={order} onReorder={onOrder} as="ol" className="min-w-0">
        {order.map((id, i) => (
          <Row key={id} id={id} index={i} count={order.length} text={text.get(id) ?? ''} person={person} row={row} compact={compact} onMove={(to) => move(i, to)} onHold={onHold} />
        ))}
      </Reorder.Group>
      <p aria-live="polite" className="sr-only">{said}</p>
    </>
  )
}

function Row({
  id, index, count, text, person, row, compact, onMove, onHold,
}: {
  id: string; index: number; count: number; text: string; person: 0 | 1; row: string; compact: boolean; onMove: (to: number) => void; onHold?: (held: boolean, id: string) => void
}) {
  // Only the grip starts a drag on touch, so swiping over the list still scrolls the page. A mouse
  // can pick a row up anywhere.
  const controls = useDragControls()
  const [held, setHeld] = useState(false)
  const start = (e: PointerEvent) => {
    e.preventDefault()
    controls.start(e)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    onMove(index + (e.key === 'ArrowUp' ? -1 : 1))
  }
  const nudge = 'grid size-9 place-items-center rounded-full transition-colors hover:bg-black/10 disabled:opacity-20'

  return (
    <Reorder.Item
      as="li"
      value={id}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => {
        setHeld(true)
        onHold?.(true, id)
      }}
      onDragEnd={() => {
        setHeld(false)
        onHold?.(false, id)
      }}
      // The compact one is joined to a ribbon, so it can't grow or cast a shadow over the join
      whileDrag={{ scale: compact ? 1 : 1.03, zIndex: 20 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`relative ${row}`}
      style={{ paddingBlock: 'calc(var(--spacing) * 1.04)' }}
    >
      <div
        data-pill={`${person}${id}`}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && !(e.target as HTMLElement).closest('button')) start(e)
        }}
        className={`flex h-full select-none items-center text-on transition-shadow duration-300 ${person === 0 ? 'bg-a' : 'bg-b'} ${
          compact ? 'rounded-l-2xl' : 'rounded-2xl pr-1.5'
        } ${held ? `cursor-grabbing shadow-[0_14px_30px_-10px_rgb(19_39_29/0.45)] ${compact ? '[clip-path:inset(-40px_0_-40px_-40px)]' : ''}` : 'cursor-grab'}`}
      >
        <button
          type="button"
          onPointerDown={start}
          onKeyDown={onKey}
          aria-label={`${text}, number ${index + 1} of ${count}. Use the up and down arrow keys to move it.`}
          className={`grid h-full shrink-0 touch-none cursor-[inherit] place-items-center rounded-l-2xl ${compact ? 'w-7 md:w-9' : 'w-11'}`}
        >
          <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" className="opacity-55" aria-hidden>
            {[2, 8, 14].flatMap((y) => [<circle key={`a${y}`} cx="2" cy={y} r="1.5" />, <circle key={`b${y}`} cx="8" cy={y} r="1.5" />])}
          </svg>
        </button>
        <span
          className={`line-clamp-2 min-w-0 flex-1 font-semibold leading-tight [overflow-wrap:anywhere] ${compact ? 'pr-2 text-[0.8125rem] md:text-[0.9375rem]' : 'text-[1.0625rem]'}`}
        >
          {text}
        </span>
        {!compact && (
          <span className="flex">
            <button type="button" tabIndex={-1} className={nudge} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${text} up`}><Arrow /></button>
            <button type="button" tabIndex={-1} className={nudge} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${text} down`}><Arrow down /></button>
          </span>
        )}
      </div>
    </Reorder.Item>
  )
}

function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={down ? 'rotate-180' : ''} aria-hidden>
      <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
    </svg>
  )
}
