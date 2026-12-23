import type { Metadata } from 'next'
import Link from 'next/link'
import ButtonLink from '@/components/site/ButtonLink'
import Playground from '@/components/site/Playground'
import { Turn as Scene } from '@/components/scenes/Moments'
import Shell, { Closing } from '@/components/site/Shell'
import { OCCASIONS } from '@/lib/occasions'
import { HOST } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const FAQ = [
  {
    q: 'Do we both need to be there?',
    a: 'No. You send a link, and they do their part whenever suits. If you’re on the same couch, there’s a button to pass the phone across instead.',
  },
  {
    q: 'Can I see their order before I’ve ranked mine?',
    a: 'It stays hidden until you’ve locked in your own. It does travel inside the link they send you, so someone technical could unpack it, but Two Lists won’t show it to you early.',
  },
  {
    q: 'What does the percentage mean?',
    a: 'How similar your two orders are. The same order scores 100, and exactly opposite ones score 0. It isn’t a grade for your relationship.',
  },
  {
    q: 'What if we disagree about everything?',
    a: 'Then you’ve found out early. The results list your gaps, biggest first, and give you a question to start on for each one.',
  },
  {
    q: 'Is it only for couples?',
    a: 'It’s written with couples in mind, but it works for any two people who are planning something, like housemates or business partners.',
  },
  {
    q: 'What does it cost?',
    a: 'Nothing. There are no accounts or ads.',
  },
]

export default function Home() {
  return (
    <Shell>
      <section className="wrap pt-6 md:pt-10">
        <h1 className="h-hero">
          <span className="block">Rank what matters.</span> <span className="block">See where you meet.</span>
        </h1>
        <div className="mt-7 grid items-end gap-x-12 gap-y-7 md:mt-9 lg:grid-cols-[1fr_auto]">
          <p className="max-w-[52ch] text-lg text-soft md:text-xl md:leading-relaxed">
            Two Lists is a free tool for couples. You each put the same priorities in order, on your own. Then you compare them and find out what to talk about.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink href="/plan">Start your two lists</ButtonLink>
            <ButtonLink href="/example" look="second">See an example</ButtonLink>
          </div>
        </div>
      </section>

      <section aria-label="Try it" className="wrap mt-8 md:mt-6">
        <Playground />
      </section>

      <section className="wrap mt-28 md:mt-40">
        <h2 className="h-section max-w-[18ch]">Three turns, on your own phones</h2>
        <ol className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-3">
          <Turn title="You start the list" text="Say what you’re planning for, add a few priorities and send the link.">
            <Scene n={0} />
            <Bars person="a" texts={['A savings buffer', 'One big trip', 'Living near the beach']} />
          </Turn>
          <Turn title="They add theirs and rank it" text="They put in what you missed, then sort the whole list with the most important at the top.">
            <Scene n={1} />
            <Bars person="b" texts={['More time together', 'Starting a business', 'A savings buffer']} numbered />
          </Turn>
          <Turn title="You rank it, then you both see" text="Their order stays hidden until yours is locked in. After that you share one page of results.">
            <Scene n={2} />
            <div className="relative h-14 w-full">
              <div className="absolute left-[18%] h-14 w-1/2 rounded-2xl bg-a" />
              <div className="absolute left-[32%] h-14 w-1/2 rounded-2xl bg-b" />
              <div className="absolute left-[32%] grid h-14 w-[36%] place-items-center rounded-2xl bg-both font-display text-2xl font-bold tracking-tight text-on">72%</div>
            </div>
          </Turn>
        </ol>
      </section>

      <section className="wrap mt-28 grid gap-x-16 gap-y-12 md:mt-40 lg:grid-cols-[5fr_6fr]">
        <div>
          <h2 className="h-section">A gap is a good place to start</h2>
          <p className="mt-6 max-w-[50ch] text-lg text-soft">
            You probably know what you agree on already. The results also list your biggest differences, and each one comes with a question to get you talking.
          </p>
          <ul className="mt-8 space-y-4 text-soft">
            {[
              ['Shared top three.', 'What you both put near the top.'],
              ['Areas of life.', 'Who leans towards family, work, home or money.'],
              ['A place for the decision.', 'Write down what you agreed and it stays with the results.'],
              ['One page to print.', 'Both lists on a sheet of A4, for the fridge or the kitchen table.'],
            ].map(([name, text]) => (
              <li key={name} className="border-t border-line pt-4"><strong className="font-semibold text-ink">{name}</strong> {text}</li>
            ))}
          </ul>
          <p className="mt-8"><Link href="/example" className="link font-semibold">See a full set of results</Link></p>
        </div>
        <div className="self-center rounded-[2rem] bg-card p-6 shadow-[0_30px_60px_-40px_rgb(19_39_29/0.35)] md:p-10">
          <p className="font-display text-2xl font-bold tracking-[-0.025em] md:text-3xl">Starting a business</p>
          <div className="mt-5 flex flex-wrap gap-2 font-semibold text-on">
            <span className="rounded-full bg-b px-4 py-1.5">Sam put it 2nd</span>
            <span className="rounded-full bg-a px-4 py-1.5">Robin put it 9th</span>
          </div>
          <p className="mt-6 text-lg leading-relaxed text-soft">
            Sam, what’s making this feel important right now? Robin, what would need to change for it to matter more to you?
          </p>
        </div>
      </section>

      <section className="wrap mt-28 md:mt-40">
        <h2 className="h-section">What are you planning?</h2>
        <p className="mt-5 max-w-[54ch] text-lg text-soft">Each of these comes with its own starter priorities and a few questions to talk over.</p>
        <ul className="mt-10 grid sm:grid-cols-2 sm:gap-x-10">
          {OCCASIONS.map((o) => (
            <li key={o.slug} className="border-t border-line">
              <Link href={`/for/${o.slug}`} className="group flex items-center justify-between gap-4 py-5 md:py-6">
                <span className="font-display text-2xl font-bold tracking-[-0.03em] md:text-[2rem]">{o.short}</span>
                {/* The two bars meet when you're on the row */}
                <span aria-hidden className="relative h-4 w-16 shrink-0">
                  <span className="absolute left-0 h-4 w-7 rounded-full bg-a transition-[left] duration-500 ease-out-soft group-hover:left-[1.125rem]" />
                  <span className="absolute right-0 h-4 w-7 rounded-full bg-b transition-[right,background-color] duration-500 ease-out-soft group-hover:right-[1.125rem] group-hover:bg-both" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap mt-28 md:mt-40">
        <div className="grid items-start gap-x-16 gap-y-10 lg:grid-cols-2">
          <h2 className="h-section">Your answers live in the link</h2>
          <div>
            <p className="max-w-[54ch] text-lg text-soft">
              There’s no database and no account. Everything you both enter is packed into the end of the web address, after the #, which browsers don’t send to websites. Keep the link and you keep the plan.
            </p>
            <p className="mt-5"><Link href="/privacy" className="link font-semibold">What does leave your browser, and when</Link></p>
          </div>
        </div>
        <div className="mt-10 overflow-hidden rounded-3xl bg-card px-5 py-6 md:px-8" role="img" aria-label={`A web address. ${HOST}/plan is sent to the website, and everything after the # stays in your browser.`}>
          <div className="flex whitespace-nowrap font-mono text-sm md:text-lg">
            <span className="shrink-0 border-b-4 border-line-strong pb-2 text-soft">{HOST}/plan</span>
            <span className="min-w-0 flex-1 overflow-hidden border-b-4 border-both pb-2">#zVZBdS-NIEP4rok-DBMiDTRI7PHEZbGYxM8kYyWAXWPhQ3V1NNdXd9XbX27KEf_-q2yQjzc5h9mBYb9</span>
          </div>
          <div className="mt-3 flex text-sm font-semibold">
            <span className="w-[8.5rem] shrink-0 text-quiet md:w-[11.5rem]">Sent</span>
            <span>Stays with you</span>
          </div>
        </div>
      </section>

      <section className="wrap mt-28 grid gap-x-16 gap-y-8 md:mt-40 lg:grid-cols-[4fr_7fr]">
        <h2 className="h-section">Questions</h2>
        <div className="border-b border-line">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group border-t border-line">
              <summary className="flex items-center justify-between gap-6 py-5 font-display text-lg font-bold tracking-[-0.015em] md:text-xl">
                {q}
                <Plus />
              </summary>
              <p className="max-w-[60ch] pb-6 text-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <Closing />
    </Shell>
  )
}

function Turn({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <li>
      <div className="flex h-80 flex-col items-center justify-end rounded-[2rem] bg-well px-6 pb-8 md:px-8" aria-hidden>{children}</div>
      <h3 className="mt-6 text-xl md:text-2xl">{title}</h3>
      <p className="mt-2.5 max-w-[42ch] text-soft">{text}</p>
    </li>
  )
}

function Bars({ texts, person, numbered = false }: { texts: string[]; person: 'a' | 'b'; numbered?: boolean }) {
  return (
    <div className="w-full max-w-72 space-y-2.5">
      {texts.map((t, i) => (
        <div key={t} className={`flex h-12 items-center gap-3 rounded-2xl px-4 text-[0.9375rem] font-semibold text-on ${person === 'a' ? 'bg-a' : 'bg-b'}`}>
          {numbered && <span className="font-display opacity-70">{i + 1}</span>}
          {t}
        </div>
      ))}
    </div>
  )
}

function Plus() {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <path d="M10 3v14M3 10h14" />
    </svg>
  )
}
