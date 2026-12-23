import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Meeting from '@/components/chart/Meeting'
import ButtonLink from '@/components/site/ButtonLink'
import SampleChart from '@/components/site/SampleChart'
import { Tossing } from '@/components/scenes/Pair'
import Shell, { Closing } from '@/components/site/Shell'
import { compare } from '@/lib/compare'
import { OCCASIONS } from '@/lib/occasions'
import { CATEGORIES, characterOf } from '@/lib/plan'
import { OCCASION_PROP } from '@/lib/props'
import { samplePlan } from '@/lib/sample'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => OCCASIONS.map(({ slug }) => ({ slug }))
const find = async ({ params }: Props) => {
  const { slug } = await params
  return OCCASIONS.find((o) => o.slug === slug)
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const o = await find(props)
  return o ? { title: o.title, description: o.description, alternates: { canonical: `/for/${o.slug}` } } : {}
}

export default async function OccasionPage(props: Props) {
  const o = await find(props)
  if (!o) notFound()
  const start = `/plan?for=${o.slug}`
  const plan = samplePlan(o)
  const c = compare(plan)!
  const pair = [characterOf(plan, 0), characterOf(plan, 1)] as const
  const areas = CATEGORIES.map((name, cat) => ({ name, ideas: o.ideas.filter((i) => i.cat === cat) })).filter((g) => g.ideas.length > 0)

  return (
    <Shell start={start}>
      <section className="wrap grid items-end gap-x-10 gap-y-4 pt-6 md:pt-10 lg:grid-cols-[1fr_22rem]">
        <div>
        <h1 className="h-page max-w-[17ch]">{o.title}</h1>
        <p className="mt-7 max-w-[56ch] text-lg text-soft md:text-xl md:leading-relaxed">{o.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={start}>Start your two lists</ButtonLink>
          <ButtonLink href="/how-it-works" look="second">How it works</ButtonLink>
        </div>
        </div>
        <Tossing characters={pair} prop={OCCASION_PROP[o.slug]} className="-order-1 h-52 w-full max-w-88 lg:order-none lg:h-72" />
      </section>

      <section className="wrap mt-16 md:mt-20" aria-labelledby="sample">
        <Meeting score={c.score} names={plan.names} characters={[pair[0], pair[1]]} reveal />
        <h2 id="sample" className="mb-6 mt-10 max-w-[60ch] !font-sans text-lg !font-normal !leading-normal !tracking-normal text-soft [text-wrap:pretty]">
          {plan.names[0]} and {plan.names[1]} are made up, but this is what you’d get: both orders side by side, green where you agree.
        </h2>
        <SampleChart plan={plan} />
      </section>

      <section className="wrap mt-28 grid gap-x-16 gap-y-10 md:mt-40 lg:grid-cols-[4fr_7fr]">
        <div>
          <h2 className="h-section">Priorities to start with</h2>
          <p className="mt-5 max-w-[40ch] text-lg text-soft">Pick from these when you make your list, and add your own.</p>
        </div>
        <dl className="border-b border-line">
          {areas.map((g) => (
            <div key={g.name} className="grid gap-x-8 gap-y-3 border-t border-line py-5 sm:grid-cols-[8rem_1fr]">
              <dt className="pt-1.5 font-display text-lg font-bold tracking-[-0.015em]">{g.name}</dt>
              <dd className="flex flex-wrap gap-2">
                {g.ideas.map((i) => <span key={i.text} className="rounded-full bg-well px-4 py-1.5 font-medium">{i.text}</span>)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap mt-28 md:mt-40">
        <h2 className="h-section">Talk about these too</h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {o.talk.map((t, i) => (
            <li key={t.question} className={`rounded-[2rem] p-7 text-on md:p-8 ${['bg-a', 'bg-both', 'bg-b'][i]}`}>
              <h3 className="text-2xl md:text-[1.7rem]">{t.question}</h3>
              <p className="mt-4">{t.why}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap mt-28 md:mt-40">
        <h2 className="text-2xl md:text-3xl">Planning something else?</h2>
        <ul className="mt-6 flex flex-wrap gap-2.5">
          {OCCASIONS.filter((x) => x !== o).map((x) => (
            <li key={x.slug}>
              <Link href={`/for/${x.slug}`} className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-line-strong px-5 font-semibold transition-colors hover:border-ink">{x.short}</Link>
            </li>
          ))}
        </ul>
      </section>
      <Closing href={start} />
    </Shell>
  )
}
