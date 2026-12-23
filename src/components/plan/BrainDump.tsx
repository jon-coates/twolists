'use client'

import { useEffect, useState, type KeyboardEvent } from 'react'
import { LIMITS } from '@/lib/plan'
import { Button, Key, TextButton, finePointer } from './ui'
import { useDictation } from './useDictation'

export type Doing = 'typing' | 'listening' | 'reading' | 'found' | null

// Write or say it all, have the AI pull out a list, then check and edit it before anything's added
export default function BrainDump({ existing, room, onAdd, onDoing }: { existing: string[]; room: number; onAdd: (texts: string[]) => void; onDoing: (doing: Doing) => void }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [found, setFound] = useState<string[] | null>(null)
  const voice = useDictation((said) => setText(said.slice(0, LIMITS.dump)), setError)
  const ready = text.trim().length >= 10

  // Tells the character above what's going on, so they can join in
  const doing: Doing = found ? 'found' : busy ? 'reading' : voice.listening ? 'listening' : text ? 'typing' : null
  useEffect(() => onDoing(doing), [doing, onDoing])

  const pullOut = async () => {
    if (busy || !ready) return
    voice.stop()
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, existing }),
        signal: AbortSignal.timeout(25_000),
      })
      if (!res.ok) throw new Error()
      const { priorities } = (await res.json()) as { priorities: string[] }
      if (priorities.length === 0) setError('There weren’t any priorities in that. Try saying a bit more about what you want.')
      else setFound(priorities)
    } catch {
      setError('The AI isn’t answering right now. Your writing is still here, so try again or add them one at a time.')
    } finally {
      setBusy(false)
    }
  }

  const kept = (found ?? []).filter((p) => p.trim())
  const count = Math.min(kept.length, room)
  const approve = () => count > 0 && onAdd(kept)
  const onModEnter = (run: () => void) => (e: KeyboardEvent) => {
    if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey)) return
    e.preventDefault()
    run()
  }

  if (found)
    return (
      <div onKeyDown={onModEnter(approve)} className="animate-step rounded-3xl bg-well p-4 md:p-6">
        <p className="font-semibold">Here’s what the AI found. Change or remove anything before you add it.</p>
        <ul className="mt-4 space-y-2">
          {found.map((p, i) => (
            <li key={i} className="flex items-center gap-1">
              <input
                value={p}
                onChange={(e) => setFound(found.map((x, j) => (j === i ? e.target.value : x)))}
                maxLength={LIMITS.item}
                aria-label={`Priority ${i + 1}`}
                className="field !py-2.5"
              />
              <RemoveButton label={p} onClick={() => setFound(found.filter((_, j) => j !== i))} />
            </li>
          ))}
        </ul>
        {kept.length > room && <p className="mt-3 text-sm text-soft">There’s room for {room} more, so the first {room} will be added.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button onClick={approve} disabled={count === 0}>{count === 1 ? 'Add it' : `Add ${count}`}</Button>
          <TextButton onClick={() => setFound(null)}>Back to my writing</TextButton>
        </div>
      </div>
    )

  return (
    <div>
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onModEnter(pullOut)}
          maxLength={LIMITS.dump}
          rows={5}
          autoFocus={finePointer()}
          placeholder={voice.supported ? 'Write it however it comes out, or tap the microphone and talk.' : 'Write it however it comes out.'}
          aria-label="Write out what matters to you"
          className="field block resize-none pr-16"
        />
        {voice.supported && (
          <button
            type="button"
            onClick={() => (voice.listening ? voice.stop() : voice.start(text))}
            aria-pressed={voice.listening}
            aria-label={voice.listening ? 'Stop listening' : 'Talk instead of typing'}
            className={`absolute bottom-3 right-3 grid size-11 place-items-center rounded-full transition-colors ${voice.listening ? 'bg-button text-button-ink' : 'bg-well hover:bg-line'}`}
          >
            {voice.listening && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-button opacity-25" />}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="relative size-5">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" />
            </svg>
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button onClick={pullOut} disabled={busy || !ready} aria-keyshortcuts="Meta+Enter Control+Enter">
          {busy ? 'Reading it…' : <>Turn it into a list <Key>Ctrl ↵</Key></>}
        </Button>
        <p className="text-sm text-quiet">This sends what you’ve written to an AI model.</p>
      </div>
      <p role="status" className="mt-3 text-soft">{voice.listening ? 'Listening. Tap the microphone when you’re done.' : error}</p>
    </div>
  )
}

export function RemoveButton({ label, onClick, className = '' }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Remove ${label}`} className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-black/10 ${className}`}>
      <svg viewBox="0 0 16 16" className="size-3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M2.5 2.5l11 11M13.5 2.5l-11 11" /></svg>
    </button>
  )
}
