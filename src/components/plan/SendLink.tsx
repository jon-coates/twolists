'use client'

import { useEffect, useRef, useState } from 'react'
import type { Character } from '@/lib/character'
import type { Person } from '@/lib/plan'
import type { PropName } from '@/lib/props'
import { SITE } from '@/lib/site'
import type { CastHandle } from '../character/Cast'
import Pair from '../scenes/Pair'
import { Button } from './ui'

type Props = {
  link: string
  to: string
  message: string
  from: Person
  characters: [Character, Character]
  stranger?: boolean // the other person hasn't made a character yet
}

// The link for the other person, and the easiest way to get it to them from this device. When it's
// copied or sent, the envelope gets thrown across.
export default function SendLink({ link, to, message, from, characters, stranger = false }: Props) {
  const [copied, setCopied] = useState(false)
  const [canShare, setCanShare] = useState(false)
  const [post, setPost] = useState<'held' | 'flying' | 'landed'>('held')
  const cast = useRef<CastHandle>(null)
  const other = (1 - from) as Person
  useEffect(() => setCanShare(typeof navigator.share === 'function'), [])

  const send = () => {
    if (post !== 'held') return cast.current?.play(from, 'hop')
    setPost('flying')
    if (!cast.current) return setPost('landed')
    cast.current.emit('bang', other)
    cast.current.toss(from, other, 'envelope', () => {
      setPost('landed')
      cast.current?.play(from, 'clap')
      cast.current?.burst('heart', 5)
    })
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
      send()
    } catch {
      // The clipboard can be blocked; the field is still there to select
    }
  }
  const share = () => navigator.share({ title: SITE.name, text: message, url: link }).then(send, () => {}) // closed without sending

  const at = <T,>(mine: T, theirs: T): [T, T] => (from === 0 ? [mine, theirs] : [theirs, mine])

  return (
    <div>
      <Pair
        ref={cast}
        characters={characters}
        mystery={at(false, stranger)}
        apart={88}
        moods={post === 'landed' ? at('wait', 'read') : at('idle', post === 'flying' ? 'idle' : 'sleep')}
        props={at<PropName | undefined>(post === 'held' ? 'envelope' : undefined, post === 'landed' ? 'envelope' : undefined)}
        className="-mb-1 h-40 w-full"
      />
      <div className="rounded-3xl bg-card p-5 shadow-[0_24px_50px_-38px_rgb(19_39_29/0.4)] md:p-7">
        <label className="block">
          <span className="text-sm font-semibold text-soft">Link for {to}</span>
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="field mt-2 truncate font-mono !text-sm" />
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          {canShare && <Button onClick={share}>Send to {to}</Button>}
          <Button look={canShare ? 'second' : 'primary'} onClick={copy}>{copied ? 'Copied' : 'Copy the link'}</Button>
        </div>
        <span role="status" className="sr-only">{copied ? 'Link copied' : ''}</span>
        <p className="mt-5 text-sm text-quiet">Everything is stored in this link and nowhere else, so it needs to be sent whole.</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl border-[1.5px] border-line px-5 py-5 md:px-7">
        <p className="font-semibold">In the same room?</p>
        <Button look="second" onClick={() => location.assign(link)}>Pass this device to {to}</Button>
      </div>
    </div>
  )
}
