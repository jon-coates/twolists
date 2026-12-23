import Link from 'next/link'
import type { ReactNode } from 'react'
import { OCCASIONS } from '@/lib/occasions'
import { CatchUp } from '../scenes/Moments'
import ButtonLink from './ButtonLink'
import Logo from './Logo'

const LINKS = [
  ['/how-it-works', 'How it works'],
  ['/example', 'Example'],
  ['/privacy', 'Privacy'],
] as const

// The header and footer around every page except the tool itself
export default function Shell({ children, start = '/plan' }: { children: ReactNode; start?: string }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-button focus:px-5 focus:py-3 focus:text-button-ink">
        Skip to the content
      </a>
      <header className="topbar sticky top-0 z-40 border-b border-line bg-page">
        <div className="wrap flex h-18 items-center justify-between gap-6 md:h-20">
        <Link href="/" aria-label="Two Lists, home" className="rounded-lg">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-7 text-[0.9688rem] font-semibold text-soft">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="hidden transition-colors hover:text-ink md:block">{label}</Link>
          ))}
          <ButtonLink href={start} className="!min-h-11 !px-5 !py-2 !text-[0.9688rem]">Start</ButtonLink>
        </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="mt-28 border-t border-line md:mt-40">
        <div className="wrap grid gap-x-8 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.6fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[34ch] text-soft">Rank what matters. See where you meet.</p>
          </div>
          <nav aria-label="Pages">
            <ul className="space-y-2.5">
              {[['/plan', 'Start your two lists'], ...LINKS].map(([href, label]) => (
                <li key={href}><Link href={href} className="text-soft transition-colors hover:text-ink">{label}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="What you’re planning">
            <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
              {OCCASIONS.map((o) => (
                <li key={o.slug}><Link href={`/for/${o.slug}`} className="text-soft transition-colors hover:text-ink">{o.short}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="wrap pb-10 text-sm text-quiet">
          Designed by <a href="https://joncoates.com.au" className="link">Jon Coates</a> in Australia.
        </p>
      </footer>
    </>
  )
}

export function Closing({ href = '/plan', title = 'Go first. They’ll catch up.' }: { href?: string; title?: string }) {
  return (
    <section className="wrap mt-28 md:mt-40">
      <CatchUp className="-mb-1 ml-auto h-44 w-full md:h-56 md:max-w-lg" />
      <div className="grid items-end gap-8 rounded-[2rem] bg-both px-7 py-12 text-on md:grid-cols-[1fr_auto] md:rounded-[2.75rem] md:px-14 md:py-16">
        <div>
          <h2 className="h-section">{title}</h2>
          <p className="mt-4 max-w-[48ch] text-lg">Add a few priorities, send the link and rank the same list. It’s free and there’s nothing to sign up for.</p>
        </div>
        <Link href={href} className={'inline-flex min-h-13 items-center justify-center rounded-full bg-on px-8 py-3 font-display text-[1.0625rem] font-bold text-white transition-transform active:scale-[0.98]'}>
          Start your two lists
        </Link>
      </div>
    </section>
  )
}
