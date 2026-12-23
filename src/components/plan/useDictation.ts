'use client'

import { useEffect, useRef, useState } from 'react'

// The browser's own speech recognition (Chrome, Edge, Safari). Words appear as you speak, after
// whatever was already typed. Where it isn't available, `supported` is false and no mic shows.
type Recognition = {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

const recogniser = () => {
  const w = window as unknown as Record<string, (new () => Recognition) | undefined>
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

export function useDictation(onText: (text: string) => void, onError: (message: string) => void) {
  const [supported, setSupported] = useState(false)
  const [listening, setListening] = useState(false)
  const rec = useRef<Recognition | null>(null)

  useEffect(() => {
    setSupported(Boolean(recogniser()))
    return () => rec.current?.abort()
  }, [])

  const start = (before: string) => {
    const SR = recogniser()
    if (!SR) return
    const r = new SR()
    r.continuous = true
    r.interimResults = true
    r.lang = navigator.language || 'en-AU'
    const base = before.trim() ? `${before.trimEnd()} ` : ''
    r.onresult = (e) => {
      // Results cover the whole session so far, so rebuild from the start each time
      let said = ''
      for (let i = 0; i < e.results.length; i++) said += e.results[i][0].transcript
      onText(base + said.trim())
    }
    r.onend = () => setListening(false)
    r.onerror = (e) => {
      setListening(false)
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') onError('The microphone is blocked. Allow it for this site in your browser’s settings, or type instead.')
      else if (e.error !== 'aborted' && e.error !== 'no-speech') onError('The microphone stopped. Try again, or type instead.')
    }
    rec.current = r
    onError('')
    r.start()
    setListening(true)
  }

  const stop = () => {
    rec.current?.stop()
    setListening(false)
  }

  return { supported, listening, start, stop }
}
