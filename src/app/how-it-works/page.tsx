import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import Shell, { Closing } from '@/components/site/Shell'

export const metadata: Metadata = {
  title: 'How it works',
  description: 'How two people rank the same list without seeing each other’s order, how the percentage is worked out, and what the AI does.',
  alternates: { canonical: '/how-it-works' },
}

export default function HowItWorks() {
  return (
    <Shell>
      <section className="wrap pt-6 md:pt-10">
        <h1 className="h-page max-w-[16ch]">You each decide before you compare</h1>
        <p className="mt-7 max-w-[56ch] text-lg text-soft md:text-xl md:leading-relaxed">
          If one of you says what you want first, the other ends up responding to that. Two Lists has you both work it out separately, so you sit down with two full answers.
        </p>
      </section>

      <section className="wrap mt-24 md:mt-32">
        <h2 className="h-section">The three turns</h2>
        <ol className="mt-10 border-b border-line">
          <Step colour="bg-a" n={1} title="One of you starts">
            Say what you’re planning for, make a character and add two or more priorities. You can type them one at a time, pick from a set of ideas, or write everything in one go and have AI pull out a list for you to check. You get a link to send.
          </Step>
          <Step colour="bg-b" n={2} title="The other adds and ranks">
            They see your list, add what’s missing and drag the whole thing into order. It starts out shuffled, so the order you typed things in doesn’t influence them. They send a new link back.
          </Step>
          <Step colour="bg-a" n={3} title="The first person ranks">
            You put the same list in order. Two Lists tells you what they added but keeps their order hidden until you’ve locked in yours. Then the results open, and you send them the final link.
          </Step>
        </ol>
      </section>

      <section className="wrap mt-24 md:mt-40">
        <h2 className="h-section">What the percentage means</h2>
        <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-2">
          <div className="max-w-[58ch] space-y-5 text-lg text-soft">
            <p>
              It measures how alike your two orders are. The same order scores 100, exactly opposite orders score 0, and two lists with nothing to do with each other come out around 50.
            </p>
            <p>
              Big differences count for much more than small ones. Swapping your fourth and fifth barely moves it. One person’s first being the other’s last moves it a lot. (For the curious, it’s Spearman’s rank correlation, stretched to run from 0 to 100.)
            </p>
            <p>
              On screen, the green covers exactly that share of each bar.
            </p>
          </div>
          <div className="space-y-5 self-center" role="img" aria-label="Three pairs of bars, overlapping by 95, 70 and 35 per cent.">
            {[95, 70, 35].map((s) => (
              <div key={s} className="relative h-16">
                <div className="absolute h-16 w-1/2 rounded-[1.25rem] bg-a" style={{ left: `${s / 4}%` }} />
                <div className="absolute h-16 w-1/2 rounded-[1.25rem] bg-b" style={{ left: `${50 - s / 4}%` }} />
                <div className="absolute grid h-16 place-items-center rounded-[1.25rem] bg-both font-display text-2xl font-bold tracking-tight text-on" style={{ left: `${50 - s / 4}%`, width: `${s / 2}%` }}>{s}%</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap mt-24 md:mt-40">
        <h2 className="h-section">How it picks what to talk about</h2>
        <div className="mt-8 max-w-[62ch] space-y-5 text-lg text-soft">
          <p>
            A priority counts as a gap when your two places for it are at least a third of the list apart. On a list of nine, that’s three places. The biggest gaps come first, and each has a question attached.
          </p>
          <p>
            Your shared top three have the best average place, leaving out gaps and anything in the bottom half. If you don’t have three like that, you’ll see fewer.
          </p>
          <p>
            These results are arithmetic on your two orders. No AI is involved in the score or in choosing the gaps.
          </p>
        </div>
      </section>

      <section className="wrap mt-24 md:mt-40">
        <h2 className="h-section">What the AI does</h2>
        <dl className="mt-10 border-b border-line">
          {[
            ['Turns your writing into a list', 'If you choose “All in one go”, a small language model reads what you wrote and suggests priorities in your own words. You check them before any are added.'],
            ['Suggests ideas', 'If you type your own goal, it comes up with a dozen priorities that fit. It also picks something for your character to hold. The goals we suggest have all this built in, so they don’t use it.'],
            ['Makes your character', 'Describe a creature in a sentence and it picks the shape, coat, eyes and ears that match. You can change any of it after.'],
            ['Sorts priorities into areas of life', 'When you lock in your order, each priority you wrote yourself is put under home, family, lifestyle, security or career.'],
            ['Looks for middle ground', 'If you ask for it on the results page, it writes a question and something to try for each of your biggest gaps, and drafts a decision for you to edit.'],
          ].map(([t, d]) => (
            <div key={t} className="grid gap-x-16 gap-y-2 border-t border-line py-7 md:grid-cols-[5fr_7fr]">
              <dt className="font-display text-xl font-bold tracking-[-0.02em] md:text-2xl">{t}</dt>
              <dd className="max-w-[58ch] text-lg text-soft">{d}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-lg text-soft">
          If the AI isn’t available, everything else still works. The <Link href="/privacy" className="link font-semibold text-ink">privacy page</Link> lists exactly what gets sent.
        </p>
      </section>
      <Closing />
    </Shell>
  )
}

function Step({ n, title, colour, children }: { n: number; title: string; colour: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[3.5rem_1fr] gap-x-5 gap-y-3 border-t border-line py-8 md:grid-cols-[5rem_4fr_7fr] md:gap-x-8">
      <span className={`grid size-14 place-items-center rounded-2xl font-display text-2xl font-bold text-on ${colour}`}>{n}</span>
      <h3 className="self-center text-2xl md:self-start md:pt-3">{title}</h3>
      <p className="col-span-2 max-w-[58ch] text-lg text-soft md:col-span-1 md:pt-2">{children}</p>
    </li>
  )
}
