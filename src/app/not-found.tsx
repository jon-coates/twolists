import type { Metadata } from 'next'
import ButtonLink from '@/components/site/ButtonLink'
import { Lost } from '@/components/scenes/Moments'
import Shell from '@/components/site/Shell'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <Shell>
      <section className="wrap pt-6 md:pt-10">
        <Lost className="mb-4 h-56 w-full max-w-96" />
        <h1 className="h-page max-w-[14ch]">This page isn’t on either list</h1>
        <p className="mt-6 max-w-[50ch] text-lg text-soft">The address might be mistyped. If someone sent you a link to a plan, ask them to send it again.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/">Go to the home page</ButtonLink>
          <ButtonLink href="/plan" look="second">Start your two lists</ButtonLink>
        </div>
      </section>
    </Shell>
  )
}
