import type { Metadata } from 'next'
import Results from '@/components/results/Results'
import Shell, { Closing } from '@/components/site/Shell'
import { EXAMPLE } from '@/lib/sample'

export const metadata: Metadata = {
  title: 'Example results',
  description: 'A full set of results from Two Lists for a made-up couple, Robin and Sam, planning their next five years.',
  alternates: { canonical: '/example' },
}

export default function ExamplePage() {
  return (
    <Shell>
      <p className="wrap pt-4 text-soft">An example, for a made-up couple. Yours will look like this.</p>
      <Results plan={EXAMPLE} />
      <Closing />
    </Shell>
  )
}
