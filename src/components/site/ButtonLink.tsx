import Link from 'next/link'
import type { ReactNode } from 'react'

export const buttonBase =
  'inline-flex min-h-13 items-center justify-center gap-2 rounded-full px-7 py-3 font-display text-[1.0625rem] font-bold tracking-[-0.01em] transition-[background-color,color,transform,opacity] duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 disabled:active:scale-100'
export const buttonLook = {
  primary: 'bg-button text-button-ink hover:bg-soft hover:text-page',
  second: 'border-[1.5px] border-line-strong text-ink hover:border-ink',
}

export default function ButtonLink({ href, children, look = 'primary', className = '' }: { href: string; children: ReactNode; look?: keyof typeof buttonLook; className?: string }) {
  return (
    <Link href={href} className={`${buttonBase} ${buttonLook[look]} ${className}`}>
      {children}
    </Link>
  )
}
