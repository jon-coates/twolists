import type { ReactNode } from 'react'
import { encodePlan, type Plan } from '@/lib/plan'

export const linkFor = async (plan: Plan) => `${location.origin}/plan#${await encodePlan(plan)}`

// Where you're up to, over a column that's a comfortable width to read and drag things around in
export function Frame({ step, names, wide = false, children }: { step?: number; names?: [string, string]; wide?: boolean; children: ReactNode }) {
  const [a, b] = names ?? ['', '']
  const steps = [a ? `${a} starts the list` : 'You start the list', b ? `${b} adds and ranks` : 'They add and rank', a ? `${a} ranks` : 'You rank', 'You both see']
  return (
    <div className={`mx-auto w-full px-5 pt-2 md:px-8 md:pt-6 ${wide ? 'max-w-4xl' : 'max-w-[42rem]'}`}>
      {step !== undefined && (
        <div className="mb-10 md:mb-14" role="img" aria-label={`Step ${step + 1} of 4: ${steps[step]}`}>
          <div className="flex gap-1.5">
            {steps.map((_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i > step ? 'bg-line' : i === 1 ? 'bg-b' : i === 3 ? 'bg-both' : 'bg-a'}`} />
            ))}
          </div>
          <p className="mt-2.5 text-sm font-semibold text-soft">{steps[step]}</p>
        </div>
      )}
      {children}
    </div>
  )
}
