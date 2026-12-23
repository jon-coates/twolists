'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LIMITS, addItems, hasItem, type Item, type Person } from '@/lib/plan'
import type { Character } from '@/lib/character'
import Cast, { type CastHandle } from '../character/Cast'
import type { ActorState } from '../character/engine'
import BrainDump, { RemoveButton, type Doing } from './BrainDump'
import { finePointer } from './ui'
import { useIdeas } from './useIdeas'

const ease = [0.16, 1, 0.3, 1] as const
const FEW = 8

// Building the list: one at a time, or all in one go. Each person can only remove their own.
export default function AddItems({ items, onChange, by, names, goal, character }: { items: Item[]; onChange: (items: Item[]) => void; by: Person; names: [string, string]; goal: string; character: Character }) {
  const [draft, setDraft] = useState('')
  const [mode, setMode] = useState<'one' | 'all'>('one')
  const [more, setMore] = useState(false)
  const { ideas, byAi, prop } = useIdeas(goal)
  const room = LIMITS.items - items.length
  const left = ideas.filter((i) => !hasItem(items, i.text))
  const add = (entries: { text: string; cat?: number }[]) => onChange(addItems(items, by, entries))

  // You're standing on the field, doing whatever you're doing
  const cast = useRef<CastHandle>(null)
  const [doing, setDoing] = useState<Doing>(null)
  const onDoing = useCallback((d: Doing) => {
    setDoing(d)
    if (d === 'found') cast.current?.play(0, 'gasp', 'clap')
  }, [])
  const busy = mode === 'one' ? (draft ? 'typing' : null) : doing
  const actors = useMemo<ActorState[]>(() => {
    const mood = busy === 'typing' ? 'write' : busy === 'listening' ? 'listen' : busy === 'reading' ? 'read' : 'idle'
    return [{ character, person: by, x: 0, face: by === 0 ? -0.2 : -0.15, mood, prop: busy === 'reading' ? 'list' : mood === 'idle' ? prop : undefined }]
  }, [character, by, busy, prop])
  const count = useRef(items.length)
  useEffect(() => {
    const change = items.length - count.current
    count.current = items.length
    if (change > 0) {
      cast.current?.play(0, items.length >= LIMITS.items ? 'clap' : items.length % 3 === 0 ? 'spin' : 'catch')
      cast.current?.burst('sparkle', 5)
    }
    if (change < 0) cast.current?.play(0, 'aw')
  }, [items.length])
  useEffect(() => {
    if (!byAi) return
    cast.current?.emit('bang', 0)
    cast.current?.play(0, 'gasp')
  }, [byAi])

  const submit = () => {
    add([{ text: draft }])
    setDraft('')
  }

  const list = (person: Person) => (
    <ul>
      <AnimatePresence initial={false}>
        {items.filter((i) => i.by === person).map((item) => (
          <motion.li key={item.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease }} className="overflow-hidden">
            <div className={`mb-2 flex min-h-13 items-center rounded-2xl pl-4 pr-1 text-on ${person === 0 ? 'bg-a' : 'bg-b'}`}>
              <span className="min-w-0 flex-1 py-2.5 font-semibold leading-snug [overflow-wrap:anywhere]">{item.text}</span>
              {person === by && <RemoveButton label={item.text} onClick={() => onChange(items.filter((i) => i.id !== item.id))} />}
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )

  return (
    <div>
      {by === 1 && (
        <div className="mb-8">
          <h2 className="mb-3 !font-sans text-base !font-semibold !tracking-normal text-soft">From {names[0]}</h2>
          {list(0)}
        </div>
      )}
      {by === 1 && <h2 className="mb-3 !font-sans text-base !font-semibold !tracking-normal text-soft">From you</h2>}
      {list(by)}

      {room <= 0 ? (
        <p className="mt-4 text-soft">That’s {LIMITS.items}, which is as many as fit.</p>
      ) : (
        <div className="mt-4">
          <div className="flex items-end justify-between gap-2">
          <div role="tablist" aria-label="How to add" className="mb-4 inline-flex rounded-full bg-well p-1">
            {([['one', 'One at a time'], ['all', 'All in one go']] as const).map(([m, label]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`min-h-10 whitespace-nowrap rounded-full px-3 text-[0.9375rem] font-semibold sm:px-5 sm:text-base transition-colors ${mode === m ? 'bg-card text-ink shadow-sm' : 'text-soft hover:text-ink'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <Cast ref={cast} actors={actors} tall={2.9} ground={6} hello={{ 0: ['wave'] }} className="-mb-0.5 h-30 w-24 shrink-0 md:w-32" />
          </div>

          {mode === 'all' ? (
            <BrainDump
              existing={items.map((i) => i.text)}
              room={room}
              onDoing={onDoing}
              onAdd={(texts) => {
                add(texts.map((text) => ({ text })))
                setMode('one')
                setDoing(null)
              }}
            />
          ) : (
            <>
              <form
                className="relative"
                onSubmit={(e) => {
                  e.preventDefault()
                  submit()
                }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoFocus={finePointer()}
                  maxLength={LIMITS.item}
                  placeholder="Add a priority"
                  aria-label="Add a priority"
                  enterKeyHint="done"
                  autoComplete="off"
                  className="field min-h-15 pr-24"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="absolute right-2 top-1/2 min-h-11 -translate-y-1/2 rounded-xl bg-button px-4 font-display font-bold text-button-ink transition-opacity disabled:opacity-0"
                >
                  Add
                </button>
              </form>

              {left.length > 0 && (
                <div className="mt-7">
                  <p className="mb-3 text-sm font-semibold text-soft">{byAi ? `Ideas for “${goal}”, from AI` : 'Or pick from these'}</p>
                  <div className="flex flex-wrap gap-2">
                    <AnimatePresence initial={false} mode="popLayout">
                      {(more ? left : left.slice(0, FEW)).map((idea) => (
                        <motion.button
                          key={idea.text}
                          layout
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.9 }}
                          transition={{ duration: 0.3, ease }}
                          type="button"
                          onClick={() => add([idea])}
                          className="min-h-11 rounded-full border-[1.5px] border-line-strong px-4 text-left text-[0.9688rem] font-medium transition-colors hover:border-ink"
                        >
                          {idea.text}
                        </motion.button>
                      ))}
                    </AnimatePresence>
                    {left.length > FEW && (
                      <button type="button" onClick={() => setMore(!more)} className="link min-h-11 px-3 text-[0.9688rem] font-semibold text-soft">
                        {more ? 'Show fewer' : 'Show more'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
