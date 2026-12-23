'use client'

import { useMemo, useRef, useState, type FormEvent } from 'react'
import { PARTS, randomCharacter, type Character, type PartKey } from '@/lib/character'
import { LIMITS, type Person } from '@/lib/plan'
import Cast, { type CastHandle } from '../character/Cast'
import type { Act } from '../character/engine'
import Portrait from '../character/Portrait'

const GROUPS = ['Face', 'Hair', 'Clothes'] as const
// Lightest to deepest, whatever order they're stored in
const SKIN_ORDER = [4, 0, 1, 2, 3, 5]

// How they show off what you've just changed
const SHOW_OFF: Record<PartKey, Act> = { skin: 'wave', hair: 'hair', hairColour: 'hair', glasses: 'glasses', beard: 'chin', hat: 'hat', outfit: 'spin', accent: 'admire' }

// Make your character. The figure turns when you drag it and reacts to each thing you change.
export default function Maker({ value, onChange, person }: { value: Character; onChange: (c: Character) => void; person: Person }) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('Hair')
  const cast = useRef<CastHandle>(null)
  const [about, setAbout] = useState('')
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const actors = useMemo(() => [{ character: value, person, mood: asking ? ('think' as const) : ('idle' as const) }], [value, person, asking])

  const transform = (c: Character) => {
    onChange(c)
    cast.current?.play(0, 'spin')
    cast.current?.burst('sparkle', 10)
  }

  // Only what they typed is sent, and it only changes the parts they mentioned
  const describe = async (e: FormEvent) => {
    e.preventDefault()
    if (asking || !about.trim()) return
    setAsking(true)
    setNote('')
    cast.current?.emit('question', 0)
    try {
      const res = await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: about }),
        signal: AbortSignal.timeout(20_000),
      })
      if (!res.ok) throw new Error()
      const { parts } = (await res.json()) as { parts: Partial<Character> }
      if (Object.keys(parts).length) transform({ ...value, ...parts })
      else setNote('Try mentioning your hair, glasses or clothes.')
    } catch {
      setNote('The AI isn’t answering right now. You can still pick everything by hand.')
    } finally {
      setAsking(false)
    }
  }

  return (
    <div className="grid gap-x-10 gap-y-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="self-start">
        <div className={`overflow-hidden rounded-[2rem] ${person === 0 ? 'bg-a-soft' : 'bg-b-soft'}`}>
          <Cast ref={cast} actors={actors} tall={3.1} ground={22} turn hello={{ 0: ['wave'] }} label="Your character" className="h-60 w-full md:h-80" />
        </div>
        <button
          type="button"
          onClick={() => transform(randomCharacter())}
          className="mt-3 min-h-11 w-full rounded-full border-[1.5px] border-line-strong px-5 font-semibold transition-colors hover:border-ink"
        >
          Surprise me
        </button>
        <form onSubmit={describe} className="mt-6">
          <label className="block">
            <span className="text-sm font-semibold text-soft">Or describe yourself</span>
            <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={LIMITS.describe} placeholder="Curly red hair, round glasses" autoComplete="off" enterKeyHint="go" className="field mt-2 !text-base" />
          </label>
          <button type="submit" disabled={asking || !about.trim()} className="mt-2 min-h-11 w-full rounded-full border-[1.5px] border-line-strong px-5 font-semibold transition-colors enabled:hover:border-ink disabled:opacity-45">
            {asking ? 'Working on it…' : 'Make me with AI'}
          </button>
          <p role="status" className="mt-2 text-sm text-soft">{note || 'Your description is sent to an AI model.'}</p>
        </form>
      </div>

      <div className="min-w-0">
        <div role="tablist" aria-label="What to change" className="inline-flex rounded-full bg-well p-1">
          {GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={group === g}
              onClick={() => setGroup(g)}
              className={`min-h-10 rounded-full px-5 font-semibold transition-colors ${group === g ? 'bg-card text-ink shadow-sm' : 'text-soft hover:text-ink'}`}
            >
              {g}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={group} className="mt-6 space-y-6">
          {PARTS.filter((p) => p.group === group).map((p) => (
            <fieldset key={p.key}>
              <legend className="mb-2.5 text-sm font-semibold text-soft">{p.label}</legend>
              <div className="flex flex-wrap gap-2">
                {(p.key === 'skin' ? SKIN_ORDER : p.options.map((_, i) => i)).map((i) => {
                  const on = value[p.key] === i
                  const pick = () => {
                    if (!on) onChange({ ...value, [p.key]: i })
                    // Taking something off gets a shake of the head instead
                    const off = i === 0 && (p.key === 'hat' || p.key === 'glasses' || p.key === 'beard')
                    cast.current?.play(0, on ? 'hop' : off ? 'hair' : SHOW_OFF[p.key])
                  }
                  if ('colours' in p)
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-label={p.options[i]}
                        aria-pressed={on}
                        title={p.options[i]}
                        onClick={pick}
                        className={`size-11 rounded-full border-[3px] border-page outline-2 transition-[outline-color] ${on ? 'outline-ink' : 'outline-line hover:outline-line-strong'}`}
                        style={{ background: p.colours[i] }}
                      />
                    )
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={p.options[i]}
                      aria-pressed={on}
                      title={p.options[i]}
                      onClick={pick}
                      className={`grid size-18 place-items-center overflow-hidden rounded-2xl border-2 transition-colors ${
                        on ? `border-ink ${person === 0 ? 'bg-a-soft' : 'bg-b-soft'}` : 'border-transparent bg-well hover:border-line-strong'
                      }`}
                    >
                      <Portrait character={{ ...value, ...(p.key === 'hair' && { hat: 0 }), [p.key]: i }} person={person} size={64} plain shot={p.group === 'Clothes' ? 'full' : 'head'} />
                    </button>
                  )
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </div>
    </div>
  )
}
