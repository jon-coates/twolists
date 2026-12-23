'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { encodeCharacter } from '@/lib/character'
import { byCategory, closeGap, compare, farGap, type Comparison, type Row } from '@/lib/compare'
import { gapQuestion, nth } from '@/lib/questions'
import { CATEGORIES, LIMITS, OTHER, characterOf, encodePlan, type Plan } from '@/lib/plan'
import { SITE } from '@/lib/site'
import type { CastHandle } from '../character/Cast'
import Portrait from '../character/Portrait'
import Meeting from '../chart/Meeting'
import { PILL, ribbon } from '../chart/ribbons'
import TwoLists from '../chart/TwoLists'
import GapTalk from '../scenes/GapTalk'
import Pair from '../scenes/Pair'
import { Button, TextButton } from '../plan/ui'
import { useTalk, type Talk } from './useTalk'

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
const inWords = (n: number) => NUMBERS[n] ?? String(n)

// The results: how close you are, what you share, where you differ, and somewhere to write down what
// you decide. `live` is a real plan, whose address holds the results; the example page isn't.
export default function Results({ plan: given, fresh = false, live = false, onStartOver }: { plan: Plan; fresh?: boolean; live?: boolean; onStartOver?: () => void }) {
  const [plan, setPlan] = useState(given)
  const c = useMemo(() => compare(plan), [plan])
  const areas = useMemo(() => byCategory(plan), [plan])
  const codes = [0, 1].map((p) => encodeCharacter(characterOf(plan, p as 0 | 1))).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const faces = useMemo(() => [characterOf(plan, 0), characterOf(plan, 1)] as [ReturnType<typeof characterOf>, ReturnType<typeof characterOf>], [codes])
  const talk = useTalk(plan, c)
  if (!c) return null
  const [a, b] = plan.names

  const saveNote = async (note: string) => {
    const { note: _, ...rest } = plan
    const next: Plan = note.trim() ? { ...rest, note: note.trim() } : rest
    setPlan(next)
    if (live) history.replaceState(null, '', `/plan#${await encodePlan(next)}`)
  }

  const face = (p: 0 | 1) => (
    <>
      {p === 0 && <Portrait character={faces[0]} person={0} size={32} />}
      <span className="truncate">{plan.names[p]}’s order</span>
      {p === 1 && <Portrait character={faces[1]} person={1} size={32} />}
    </>
  )

  return (
    <div>
      <section className="wrap pt-4 md:pt-8">
        <h1 className="h-page max-w-[18ch]">{c.verdict}</h1>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <p className="max-w-[56ch] text-lg text-soft">
            {a} and {b}{plan.goal ? `, planning for “${plan.goal}”` : ''}. The green is how alike your two orders are, across all {plan.items.length} priorities.
          </p>
          <PdfButton plan={plan} look="second" />
        </div>
        <div className="mt-6"><Meeting score={c.score} names={plan.names} characters={faces} reveal /></div>
      </section>

      {live && fresh && (
        <div className="wrap mt-12">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-3xl bg-both-soft px-6 py-6 md:px-9">
            <div>
              <p className="font-display text-xl font-bold tracking-[-0.02em]">{b} hasn’t seen this yet</p>
              <p className="mt-1 text-soft">Send it over and you’ll both have the same page.</p>
            </div>
            <ShareButton label={`Send it to ${b}`} />
          </div>
        </div>
      )}

      {c.sharedTop.length > 0 && (
        <Section title={c.sharedTop.length === 1 ? 'What matters to you both' : `${inWords(c.sharedTop.length)} things that matter to you both`} lead="The highest on both lists taken together, leaving out anything you’re far apart on.">
          <ol className={`grid gap-4 ${c.sharedTop.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {c.sharedTop.map((r, i) => (
              <li key={r.item.id} className="flex min-h-44 flex-col justify-between gap-6 rounded-[2rem] bg-both p-6 text-on md:min-h-56 md:p-7">
                <span className="font-display text-5xl font-bold leading-none tracking-[-0.04em]">{i + 1}</span>
                <span>
                  <span className="block font-display text-2xl font-bold leading-[1.1] tracking-[-0.025em] [overflow-wrap:anywhere]">{r.item.text}</span>
                  <span className="mt-2 block text-sm font-semibold">{r.a === r.b ? `Both put it ${nth(r.a)}` : `${a} ${nth(r.a)}, ${b} ${nth(r.b)}`}</span>
                </span>
              </li>
            ))}
          </ol>
          {c.aligned.length > 0 && (
            <p className="mt-6 max-w-[60ch] text-lg text-soft">
              You’re also close on {list(c.aligned.map((r) => r.item.text))}.
            </p>
          )}
        </Section>
      )}

      <Gaps c={c} plan={plan} faces={faces} talk={talk} />

      <Section title="Both lists, side by side" lead="Most important at the top. A solid green bar means you gave it nearly the same place, and a thin one means you’re far apart.">
        <TwoLists entries={plan.items} orders={plan.ranks as [string[], string[]]} names={[face(0), face(1)]} />
      </Section>

      {areas && areas.rows.length > 1 && <Areas plan={plan} areas={areas} faces={faces} />}

      <Section title="What did you decide?" lead="Write it down while you both remember. It’s kept in the link and printed on the PDF.">
        <Note value={plan.note ?? ''} onSave={saveNote} example={!live} faces={faces} talk={talk} />
      </Section>

      <section className="wrap mt-24 md:mt-32">
        <div className="grid items-center gap-x-12 overflow-hidden rounded-[2rem] bg-well md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <div className="px-6 pt-9 md:py-14 md:pl-12 md:pr-0">
            <h2 className="h-section">Print it for the fridge</h2>
            <p className="mt-4 max-w-[46ch] text-lg text-soft">
              One A4 page with your score, both lists and {plan.note ? 'what you decided' : 'space to write what you decide'}. There’s a code to scan that opens these results.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <PdfButton plan={plan} look="primary" />
              <PdfButton plan={plan} mono />
              {live && <ShareButton look="second" label="Share these results" />}
            </div>
          </div>
          <Sheet plan={plan} score={c.score} />
        </div>
        {onStartOver && <div className="mt-8"><TextButton onClick={onStartOver}>Start a new one</TextButton></div>}
      </section>
    </div>
  )
}

const list = (texts: string[]) => {
  const q = texts.map((t) => `“${t}”`)
  return q.length < 2 ? q.join('') : `${q.slice(0, -1).join(', ')} and ${q[q.length - 1]}`
}

function Section({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section className="wrap mt-24 md:mt-36">
      <h2 className="h-section max-w-[22ch]">{title}</h2>
      {lead && <p className="mt-4 max-w-[58ch] text-lg text-soft">{lead}</p>}
      <div className="mt-9 md:mt-12">{children}</div>
    </section>
  )
}

/* ─── The gaps ─────────────────────────────────────────────── */

type Faces = [ReturnType<typeof characterOf>, ReturnType<typeof characterOf>]

function Gaps({ c, plan, faces, talk }: { c: Comparison; plan: Plan; faces: Faces; talk: Talk }) {
  const [a, b] = plan.names
  const [open, setOpen] = useState(0)
  if (c.apart.length === 0)
    return (
      <Section title="No big gaps" lead="Nothing on your list is more than a few places apart. The side-by-side view below has the small differences.">
        <Pair characters={faces} apart={36} moods={['dance', 'dance']} className="h-44 w-full max-w-80" />
      </Section>
    )
  const current = c.apart[open] ?? c.apart[0]
  return (
    <Section
      title={c.apart.length === 1 ? 'One thing to talk about' : `${inWords(c.apart.length)} things to talk about`}
      lead="The biggest gap is first. Take them one at a time, and let whoever ranked it higher go first."
    >
      <GapTalk characters={faces} speaker={current.a < current.b ? 0 : 1} thinking={talk.state === 'busy'} className="-mt-4 mb-[-1px] ml-auto h-36 w-60 md:-mt-32 md:h-48 md:w-80" />
      <div className="border-b border-line">
        {c.apart.map((r, i) => {
          const more = talk.gaps?.[i]
          return (
            <details key={r.item.id} name="gap" open={i === 0} onToggle={(e) => e.currentTarget.open && setOpen(i)} className="group border-t border-line">
              <summary className="flex flex-wrap items-center gap-x-6 gap-y-3 py-6">
                <span className="min-w-0 flex-1 basis-72 font-display text-2xl font-bold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] md:text-[2rem]">{r.item.text}</span>
                <Places r={r} names={plan.names} />
              </summary>
              <div className="max-w-[58ch] pb-8 text-lg leading-relaxed text-soft md:text-xl md:leading-relaxed">
                <p>{more?.question || gapQuestion(r.item.text, i, { name: a, place: r.a }, { name: b, place: r.b })}</p>
                {more?.middle && (
                  <p className="animate-step mt-5 rounded-3xl bg-both-soft px-5 py-4 text-ink md:px-6">
                    <span className="block text-sm font-semibold text-soft">Something to try, from AI</span>
                    {more.middle}
                  </p>
                )}
              </div>
            </details>
          )
        })}
      </div>
      {!talk.gaps && (
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button look="second" onClick={() => talk.ask()} disabled={talk.state === 'busy'}>{talk.state === 'busy' ? 'Thinking about it…' : 'Find some middle ground with AI'}</Button>
          <p role="status" className="max-w-[44ch] text-sm text-quiet">
            {talk.state === 'failed' ? 'The AI isn’t answering right now. The questions above still work.' : 'This sends your goal, these priorities and their places to an AI model, without your names.'}
          </p>
        </div>
      )}
    </Section>
  )
}

function Places({ r, names }: { r: Row; names: [string, string] }) {
  return (
    <span className="flex flex-wrap gap-2 text-[0.9375rem] font-semibold text-on">
      <span className="rounded-full bg-a px-3.5 py-1">{names[0]} {nth(r.a)}</span>
      <span className="rounded-full bg-b px-3.5 py-1">{names[1]} {nth(r.b)}</span>
    </span>
  )
}

/* ─── Areas of life ────────────────────────────────────────── */

function Areas({ plan, areas, faces }: { plan: Plan; areas: NonNullable<ReturnType<typeof byCategory>>; faces: [ReturnType<typeof characterOf>, ReturnType<typeof characterOf>] }) {
  const [a, b] = plan.names
  const [la, lb] = areas.leans
  const name = (cat: number) => CATEGORIES[cat].toLowerCase()
  const title =
    la && lb ? `${a} leans towards ${name(la.cat)}, ${b} towards ${name(lb.cat)}`
    : la ? `${a} leans towards ${name(la.cat)}`
    : lb ? `${b} leans towards ${name(lb.cat)}`
    : 'You weigh the areas of life about the same'
  const unsorted = plan.items.some((i) => i.cat === undefined)
  return (
    <Section title={title} lead="Your priorities grouped by area of life. A longer bar means that person put them higher up, on average.">
      <ul className="border-b border-line">
        {areas.rows.map((r) => (
          <li key={r.cat} className="grid gap-x-10 gap-y-4 border-t border-line py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center">
            <div>
              <h3 className="text-2xl">{CATEGORIES[r.cat]}</h3>
              <p className="mt-1 text-soft [overflow-wrap:anywhere]">{r.items.map((i) => i.text).join(', ')}</p>
            </div>
            <div className="space-y-2">
              {([0, 1] as const).map((p) => (
                <div key={p} className="flex items-center gap-3">
                  <Portrait character={faces[p]} person={p} size={28} />
                  <span className="sr-only">{plan.names[p]}: {Math.round(r.weight[p] * 100)} out of 100</span>
                  <div className="h-5 flex-1 rounded-full bg-well">
                    <motion.div
                      className={`h-full rounded-full ${p === 0 ? 'bg-a' : 'bg-b'}`}
                      initial={{ width: '1.25rem' }}
                      whileInView={{ width: `max(1.25rem, ${r.weight[p] * 100}%)` }}
                      viewport={{ once: true, margin: '-60px' }}
                      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: p * 0.08 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-[60ch] text-sm text-quiet">
        An AI model sorts the priorities you wrote yourselves into areas.
        {unsorted && ` It couldn’t sort some of yours, so they’re under ${CATEGORIES[OTHER]}.`}
      </p>
    </Section>
  )
}

/* ─── The end ──────────────────────────────────────────────── */

function Note({ value, onSave, example, faces, talk }: { value: string; onSave: (note: string) => void; example: boolean; faces: Faces; talk: Talk }) {
  const [text, setText] = useState(value)
  const [saved, setSaved] = useState(Boolean(value))
  const cast = useRef<CastHandle>(null)
  const changed = text.trim() !== value.trim()
  const draft = async () => {
    const got = talk.draft ?? (await talk.ask())?.draft
    if (!got) return
    setText(got)
    cast.current?.play(1, 'clap')
  }
  return (
    <form
      className="max-w-[46rem]"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(text)
        setSaved(true)
        for (const p of [0, 1]) cast.current?.play(p, 'highfive', 'clap')
        setTimeout(() => cast.current?.burst('confetti'), 350)
      }}
    >
      <Pair ref={cast} characters={faces} apart={36} moods={talk.state === 'busy' ? ['think', 'think'] : changed ? ['write', 'read'] : ['idle', 'idle']} className="-mb-1 ml-auto h-36 w-60 md:h-40" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={LIMITS.note} aria-label="What you decided" placeholder="This year we’ll… and we’ll look at the rest again in…" className="field block resize-none !rounded-3xl !p-5" />
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" disabled={!changed}>{saved && !changed ? 'Saved' : 'Save it'}</Button>
        {!text.trim() && <TextButton onClick={draft} disabled={talk.state === 'busy'}>{talk.state === 'busy' ? 'Writing a draft…' : 'Draft one with AI'}</TextButton>}
        <p role="status" className="text-sm text-quiet">
          {saved && !changed && !example ? 'It’s in this page’s link now, so share the results again if they’ve already been sent.' : talk.state === 'failed' && !text ? 'The AI isn’t answering right now.' : ''}
        </p>
      </div>
      {!text.trim() && talk.state === 'idle' && <p className="mt-3 text-sm text-quiet">A draft is written from your goal, your top priorities and your gaps. Your names aren’t sent.</p>}
    </form>
  )
}

// Always shares this page's address as it is now, which includes any note
function ShareButton({ label, look }: { label: string; look?: 'primary' | 'second' }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = location.href
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: SITE.name, text: 'Here’s where we meet:', url }).catch(() => {})
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // Clipboard blocked; the address bar has the same link
    }
  }
  return <Button look={look} onClick={share}><span role="status">{copied ? 'Link copied' : label}</span></Button>
}

// The top of the PDF in miniature, peeking up from the bottom of its panel
function Sheet({ plan, score }: { plan: Plan; score: number }) {
  const [ra, rb] = plan.ranks as [string[], string[]]
  const n = ra.length
  const [close, far] = [closeGap(n), farGap(n)]
  const gapOf = (id: string) => Math.abs(ra.indexOf(id) - rb.indexOf(id))
  const row = 170 / Math.max(n, 6)
  const share = score / 100
  const left = 60 + share * 40
  return (
    <svg viewBox="0 0 280 250" className="mx-auto mt-10 block w-[84%] max-w-88 self-end md:mt-12 md:w-full" aria-hidden>
      <g transform="rotate(-3 140 250)">
        <rect x="16" y="14" width="248" height="290" rx="5" fill="#fff" />
        <rect x="32" y="30" width="86" height="9" rx="2" className="fill-on" />
        <rect x={left} y="48" width="80" height="16" rx="5" className="fill-a" />
        <rect x={left + (1 - share) * 80} y="48" width="80" height="16" rx="5" className="fill-b" />
        <rect x={left + (1 - share) * 80} y="48" width={share * 80} height="16" rx="5" className="fill-both" />
        <g transform="translate(32 78)">
          <svg x="86" width="44" height={row * n} viewBox={`0 0 100 ${n}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="sheet-far" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">
                <stop offset="0.5" stopColor="var(--color-a)" />
                <stop offset="0.5" stopColor="var(--color-b)" />
              </linearGradient>
            </defs>
            {[...ra].sort((x, y) => gapOf(x) - gapOf(y)).map((id) => (
              <path key={id} d={ribbon(ra.indexOf(id), rb.indexOf(id), n)} fill={gapOf(id) <= close ? 'var(--color-both)' : gapOf(id) >= far ? 'url(#sheet-far)' : '#a5d8a6'} />
            ))}
          </svg>
          {ra.map((id, i) => (
            <g key={id} transform={`translate(0 ${(i + (1 - PILL) / 2) * row})`}>
              <rect width="86" height={row * PILL} rx="3" className="fill-a" />
              <rect x="130" width="86" height={row * PILL} rx="3" className="fill-b" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}

function PdfButton({ plan, look = 'second', mono = false }: { plan: Plan; look?: 'primary' | 'second'; mono?: boolean }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const download = async () => {
    setState('busy')
    try {
      const { downloadPdf } = await import('@/lib/pdf')
      await downloadPdf(plan, mono)
      setState('idle')
    } catch (e) {
      console.error(e)
      setState('failed')
    }
  }
  const label = state === 'busy' ? 'Making the PDF…' : state === 'failed' ? 'That didn’t work. Try the PDF again' : mono ? 'Black and white version' : 'Download as a PDF'
  if (mono) return <TextButton onClick={download} disabled={state === 'busy'}>{label}</TextButton>
  return (
    <Button look={look} onClick={download} disabled={state === 'busy'}>
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 2v9M5 7.5 9 11.5l4-4M2.5 15.5h13" /></svg>
      {label}
    </Button>
  )
}
