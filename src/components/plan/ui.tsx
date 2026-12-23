'use client'

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { buttonBase, buttonLook } from '../site/ButtonLink'

export function Button({
  look = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof buttonLook; ref?: Ref<HTMLButtonElement> }) {
  return <button type="button" className={`${buttonBase} ${buttonLook[look]} ${className}`} {...props} />
}

export function TextButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`link min-h-11 font-semibold text-soft hover:text-ink ${className}`} {...props} />
}

// A small key cap, shown only where there's likely to be a keyboard
export function Key({ children }: { children: ReactNode }) {
  return (
    <kbd aria-hidden className="ml-1 hidden rounded-md border border-current px-1.5 font-sans text-xs font-semibold leading-5 opacity-60 [@media(pointer:fine)]:inline-block">
      {children}
    </kbd>
  )
}

// One step: a question, what goes under it, and the way on
export function Screen({
  title,
  lead,
  children,
  actions,
  onBack,
}: {
  title: ReactNode
  lead?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  onBack?: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  // Start each step at the top, and tell a screen reader where it is, unless a field took focus
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (!heading.current?.closest('section')?.contains(document.activeElement)) heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section className="animate-step">
      <h1 ref={heading} tabIndex={-1} className="h-screen-title outline-none">{title}</h1>
      {lead && <div className="mt-4 max-w-[54ch] text-lg text-soft">{lead}</div>}
      {children && <div className="mt-8">{children}</div>}
      {(actions || onBack) && (
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
          {actions}
          {onBack && <TextButton onClick={onBack}>Back</TextButton>}
        </div>
      )}
    </section>
  )
}

// Keeps what someone's typed for as long as the tab is open, so a reload or a trip to another app
// doesn't lose it. sessionStorage stays on the device and goes when the tab closes.
export function useDraft<T>(key: string, initial: T): [T, (next: T | ((old: T) => T)) => void, () => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key)
      return saved ? { ...initial, ...JSON.parse(saved) } : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked: it still works, it just won't survive a reload
    }
  }, [key, value])
  const clear = () => {
    try {
      sessionStorage.removeItem(key)
    } catch {}
  }
  return [value, setValue, clear]
}

// Focus fields straight away with a mouse and keyboard. On phones that would throw the keyboard up
// over the question.
export const finePointer = () => typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches
