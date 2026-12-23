import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Shell from '@/components/site/Shell'

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'Two Lists has no accounts, database, cookies or analytics. Here’s what does leave your browser, and when.',
  alternates: { canonical: '/privacy' },
}

export default function Privacy() {
  return (
    <Shell>
      <section className="wrap pt-6 md:pt-10">
        <h1 className="h-page max-w-[15ch]">What happens to what you write</h1>
        <p className="mt-7 max-w-[56ch] text-lg text-soft md:text-xl md:leading-relaxed">
          Two Lists has no accounts, no database, no cookies and no analytics. Your plan is stored in its own link. A few features do send text to an AI service, and they’re listed below.
        </p>
      </section>

      <div className="wrap mt-20 md:mt-28">
        <Part title="Where your plan is kept">
          <p>Your names, priorities, orders and characters are packed into the web address after the #. Browsers don’t send that part to websites, so this site never receives it.</p>
          <p>Anyone with the link can open the plan, so send it the way you’d send anything private. It isn’t encrypted. Someone technical could unpack a link and read an order before the site would show it to them.</p>
          <p>If you lose the link, the plan is gone. There’s no copy to recover.</p>
        </Part>
        <Part title="What’s kept on your device">
          <p>While you’re partway through a turn, your browser holds a draft so that a reload doesn’t wipe it. It’s deleted when you close the tab. Your browser’s history will also have the links you’ve opened, like any other page.</p>
        </Part>
        <Part title="What’s sent to the AI">
          <ul className="space-y-4">
            <li><strong className="font-semibold text-ink">If you use “All in one go”:</strong> what you wrote, and the priorities already on your list.</li>
            <li><strong className="font-semibold text-ink">If you type your own goal:</strong> the goal, to get ideas that fit it.</li>
            <li><strong className="font-semibold text-ink">If you describe a character for the AI to make:</strong> your description.</li>
            <li><strong className="font-semibold text-ink">When you lock in your order:</strong> the text of each priority you wrote yourself, to sort it into an area of life. The built-in ones aren’t sent.</li>
            <li><strong className="font-semibold text-ink">If you ask for middle ground or a draft decision:</strong> your goal, the priorities you share, and your biggest gaps with the place each of you gave them.</li>
          </ul>
          <p>Your names, your full orders and your score are never sent, unless you write a name into something that is.</p>
          <p>These go through this site’s server to OpenRouter, which passes them to the company running the model. This site doesn’t store them or write them to its logs, and it asks OpenRouter to only use companies that don’t keep or train on what they’re sent. OpenRouter and the model companies have their own privacy policies.</p>
        </Part>
        <Part title="If you use the microphone">
          <p>Dictation is done by your browser, and some browsers send the audio to their maker to be turned into text. Chrome sends it to Google, for example. The recording doesn’t come to this site.</p>
        </Part>
        <Part title="What the hosting company sees">
          <p>Like any website, the servers this runs on keep short-term records of requests, such as your IP address and which page was asked for. Those don’t include the part of the link after the #.</p>
        </Part>
      </div>
    </Shell>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-16 gap-y-4 border-t border-line py-10 md:py-12 lg:grid-cols-[4fr_7fr]">
      <h2 className="text-2xl md:text-3xl">{title}</h2>
      <div className="max-w-[62ch] space-y-4 text-lg text-soft">{children}</div>
    </section>
  )
}
