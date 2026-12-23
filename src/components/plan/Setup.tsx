'use client'

import { useEffect, useRef, useState } from 'react'
import { characterFromName, encodeCharacter, type Character } from '@/lib/character'
import { OCCASIONS } from '@/lib/occasions'
import { LIMITS, type Item } from '@/lib/plan'
import { OCCASION_PROP } from '@/lib/props'
import type { CastHandle } from '../character/Cast'
import Pair from '../scenes/Pair'
import AddItems from './AddItems'
import Maker from './Maker'
import SendLink from './SendLink'
import { Button, Key, Screen, TextButton, finePointer, useDraft } from './ui'
import { Frame, linkFor } from './Frame'

type Draft = { at: number; me: string; them: string; goal: string; character: Character | null; items: Item[] }
const EMPTY: Draft = { at: 0, me: '', them: '', goal: '', character: null, items: [] }
const NEEDED = 2

// The first person: who it's for, what it's for, a character, and a few priorities to start with
export default function Setup() {
  const [d, setDraft, clear] = useDraft('twolists:setup', EMPTY)
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }))
  const go = (at: number) => set({ at })
  const [link, setLink] = useState('')
  const [me, them, goal] = [d.me.trim(), d.them.trim(), d.goal.trim()]
  const character = d.character ?? characterFromName(me || 'you')

  // Coming from one of the /for pages, the goal is already chosen
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get('for')
    if (!location.search) return
    history.replaceState(null, '', '/plan')
    const o = OCCASIONS.find((o) => o.slug === slug)
    if (o) set({ goal: o.goal })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The link is made fresh whenever they reach the last step, so going back to change something works
  useEffect(() => {
    if (d.at !== 4) return
    linkFor({ v: 1, goal, names: [me, them], items: d.items, ranks: [null, null], avatars: [d.character ? encodeCharacter(d.character) : null, null] }).then(setLink)
  }, [d.at, d.items, d.character, goal, me, them])

  // Each stands on their own name field where the two are side by side
  const [apart, setApart] = useState(62)
  useEffect(() => {
    const wide = matchMedia('(min-width: 40rem)')
    const place = () => setApart(wide.matches ? 156 : 62)
    place()
    wide.addEventListener('change', place)
    return () => wide.removeEventListener('change', place)
  }, [])

  // The other one's asleep until they have a name
  const cast = useRef<CastHandle>(null)
  const awake = them !== ''
  const wasAwake = useRef(awake)
  useEffect(() => {
    if (awake && !wasAwake.current) {
      cast.current?.emit('bang', 1)
      cast.current?.play(1, 'gasp', 'wave')
    }
    wasAwake.current = awake
  }, [awake])

  // What they're planning for turns up in their hands, before you pick it and as you do
  const [eyeing, setEyeing] = useState<string | null>(null)
  const [picked, setPicked] = useState(false)
  const chosen = OCCASIONS.find((o) => o.slug === eyeing) ?? OCCASIONS.find((o) => o.goal === goal)
  const pick = (o: (typeof OCCASIONS)[number]) => {
    if (picked) return
    set({ goal: o.goal })
    setPicked(true)
    cast.current?.play(0, 'hop')
    cast.current?.play(1, 'clap')
    cast.current?.burst('sparkle', 9)
    setTimeout(() => {
      setPicked(false)
      setEyeing(null)
      go(2)
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000)
  }
  const pair = [character, characterFromName(them || 'them')] as [Character, Character]

  return (
    <Frame step={d.at === 4 ? 1 : 0} names={d.at > 0 ? [me, them] : undefined} wide={d.at === 2}>
      {d.at === 0 && (
        <Screen title="Who’s making this plan?" lead="You’ll each rank the same list on your own, so neither of you is swayed by the other.">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (me && them) go(1)
            }}
          >
            <Pair ref={cast} characters={pair} mystery={[false, true]} apart={apart} moods={[me ? 'idle' : 'think', awake ? 'idle' : 'sleep']} hello={{ 0: ['wave'] }} className="-mb-px h-44 w-full" />
            <div className="grid gap-4 sm:grid-cols-2">
              <NameField label="Your name" value={d.me} onChange={(v) => set({ me: v })} colour="bg-a" autoComplete="given-name" autoFocus />
              <NameField label="Their name" value={d.them} onChange={(v) => set({ them: v })} colour="bg-b" />
            </div>
            <div className="mt-10"><Button type="submit" disabled={!me || !them}>Next <Key>↵</Key></Button></div>
          </form>
        </Screen>
      )}

      {d.at === 1 && (
        <Screen title={`What are you and ${them} planning for?`} lead="You’ll both rank your priorities with this in mind." onBack={() => go(0)}
          actions={<Button onClick={() => go(2)}>{goal ? 'Next' : 'Skip this'} <Key>↵</Key></Button>}
        >
          <Pair
            ref={cast}
            characters={pair}
            mystery={[false, true]}
            apart={54}
            moods={chosen ? ['idle', 'idle'] : goal ? ['write', 'read'] : ['think', 'think']}
            props={[chosen && OCCASION_PROP[chosen.slug]]}
            className="-mb-1 h-36 w-full"
          />
          <form onSubmit={(e) => { e.preventDefault(); go(2) }}>
            <input value={d.goal} onChange={(e) => set({ goal: e.target.value })} maxLength={LIMITS.goal} placeholder="Say it in your own words" aria-label="What you’re planning for" autoFocus={finePointer()} autoComplete="off" enterKeyHint="next" className="field min-h-15" />
          </form>
          <p className="mb-3 mt-7 text-sm font-semibold text-soft">Or pick one</p>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((o) => (
              <button
                key={o.slug}
                type="button"
                aria-pressed={goal === o.goal}
                onClick={() => pick(o)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setEyeing(o.slug)}
                onPointerLeave={() => !picked && setEyeing(null)}
                onFocus={() => setEyeing(o.slug)}
                onBlur={() => !picked && setEyeing(null)}
                className={`min-h-11 rounded-full border-[1.5px] px-4 font-medium transition-colors ${goal === o.goal ? 'border-ink bg-a text-on' : 'border-line-strong hover:border-ink'}`}
              >
                {o.goal}
              </button>
            ))}
          </div>
        </Screen>
      )}

      {d.at === 2 && (
        <Screen title={`This is you, ${me}`} lead={`Change anything you like, or keep this one. ${them} will make their own.`} onBack={() => go(1)}
          actions={<Button onClick={() => set({ character, at: 3 })}>That’s me</Button>}
        >
          <Maker value={character} onChange={(c) => set({ character: c })} person={0} />
        </Screen>
      )}

      {d.at === 3 && (
        <Screen title="What matters to you?" lead={`Add a few to get started. ${them} can add more, and you’ll rank the lot later.`} onBack={() => go(2)}
          actions={
            <>
              <Button onClick={() => go(4)} disabled={d.items.length < NEEDED}>That’s enough for now</Button>
              {d.items.length < NEEDED && <p className="text-sm text-quiet">Add at least two.</p>}
            </>
          }
        >
          <AddItems items={d.items} onChange={(items) => set({ items })} by={0} names={[me, them]} goal={goal} character={character} />
        </Screen>
      )}

      {d.at === 4 && (
        <Screen title={`Now it’s ${them}’s turn`} lead={`They’ll add what you missed and rank the list, then send you a link back so you can rank it too.`} onBack={() => go(3)}
          actions={<TextButton onClick={() => { clear(); setDraft(EMPTY) }}>Clear this and start again</TextButton>}
        >
          {link && <SendLink link={link} to={them} from={0} characters={pair} stranger message={`I’ve started a list of what matters to us${goal ? ` for “${goal}”` : ''}. Add yours and put them in order:`} />}
        </Screen>
      )}
    </Frame>
  )
}

function NameField({ label, value, onChange, colour, autoComplete = 'off', autoFocus = false }: { label: string; value: string; onChange: (v: string) => void; colour: string; autoComplete?: string; autoFocus?: boolean }) {
  return (
    <label className={`block rounded-3xl p-4 text-on ${colour}`}>
      <span className="font-semibold">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={LIMITS.name}
        autoComplete={autoComplete}
        autoFocus={autoFocus && finePointer()}
        enterKeyHint="next"
        className="mt-1.5 w-full rounded-xl border-2 border-transparent bg-white/70 px-3.5 py-2.5 text-lg font-semibold text-on focus:border-on focus:bg-white focus:outline-none"
      />
    </label>
  )
}
