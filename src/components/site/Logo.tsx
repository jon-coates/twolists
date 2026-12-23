import { SITE } from '@/lib/site'

// Two short lists sliding over each other, green where they meet
export function Mark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      {[
        { y: 3, a: [2, 20], b: [11, 30] },
        { y: 12.5, a: [2, 14.5], b: [12, 30] },
        { y: 22, a: [2, 25], b: [7, 30] },
      ].map(({ y, a, b }) => (
        <g key={y}>
          <rect x={a[0]} y={y} width={a[1] - a[0]} height="7" rx="3.5" fill="#ffd23f" />
          <rect x={b[0]} y={y} width={b[1] - b[0]} height="7" rx="3.5" fill="#7cc4f8" />
          <rect x={b[0]} y={y} width={a[1] - b[0]} height="7" rx={Math.min(3.5, (a[1] - b[0]) / 2)} fill="#62bd68" />
        </g>
      ))}
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-xl font-bold tracking-[-0.03em]">
      <Mark />
      {SITE.name}
    </span>
  )
}
