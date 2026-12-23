import { NextResponse } from 'next/server'
import { SORTER, open } from '@/lib/ai'
import { CATEGORIES, LIMITS, OTHER, type Category } from '@/lib/plan'

// Sorts the priorities people wrote into areas of life, with Jev, a decision model. It answers a
// typed `choice` question, so there's no text to parse. Only the priorities are sent: no names, no
// goal and no rankings. See https://openrouter.ai/docs/guides/community/jev

const CRITERIA: Record<Category, string> = {
  Home: 'Where and how they live: the house, the area, space at home, the commute.',
  Family: 'Children, relatives, schooling and childcare, and time together as a family or couple.',
  Lifestyle: 'Spending, travel, holidays, hobbies, pets, going out and experiences.',
  Security: 'Savings, debt, the mortgage, insurance, retirement and freedom from money stress.',
  Career: 'Jobs and work: changing roles, study, pay, or starting a business.',
  Other: 'Anything that does not fit the categories above.',
}

async function sort(key: string, text: string): Promise<number> {
  const res = await fetch('https://openrouter.ai/api/alpha/decisions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: SORTER,
      state: { priority: text },
      questions: {
        category: {
          type: 'choice',
          instructions: 'A couple listed this priority for their shared plans. Which area of life is it about?',
          criteria: CRITERIA,
        },
      },
    }),
    signal: AbortSignal.timeout(7_000),
  })
  if (!res.ok) throw new Error(`Jev ${res.status}`)
  const data = await res.json()
  const index = CATEGORIES.findIndex((c) => c === data?.answers?.category?.choice)
  return index === -1 ? OTHER : index
}

export async function POST(req: Request) {
  const opened = await open(req)
  if ('error' in opened) return opened.error
  const { key, body } = opened

  const items = (Array.isArray(body.items) ? body.items : [])
    .slice(0, LIMITS.items)
    .filter((i): i is { id: string; text: string } => typeof i?.id === 'string' && i.id.length <= 8 && typeof i.text === 'string' && i.text.trim() !== '')

  // One small question each, all at once. Any that fail are left out, so the page can say they
  // weren't sorted.
  const results = await Promise.allSettled(items.map((i) => sort(key, i.text.slice(0, LIMITS.item))))
  const failed = results.filter((r) => r.status === 'rejected')
  if (failed.length) console.error(`categorise: ${failed.length} of ${items.length} failed`, String(failed[0].reason))
  if (items.length > 0 && failed.length === items.length) return NextResponse.json({ error: 'Sorting failed' }, { status: 502 })

  return NextResponse.json({
    categories: Object.fromEntries(items.flatMap((i, n) => {
      const r = results[n]
      return r.status === 'fulfilled' ? [[i.id, r.value]] : []
    })),
  })
}
