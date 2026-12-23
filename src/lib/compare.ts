// Everything the results say is worked out here from the two orders. No model is involved.

import { CATEGORIES, OTHER, type Item, type Plan } from './plan'

export type Row = {
  item: Item
  a: number // 1-based rank from person 0
  b: number // 1-based rank from person 1
  gap: number
  avg: number
}

export type Comparison = {
  rows: Row[] // combined order, most shared importance first
  score: number // 0–100
  verdict: string
  close: number // a gap this size or smaller counts as agreeing
  far: number // a gap this size or bigger is worth a conversation
  sharedTop: Row[]
  aligned: Row[]
  apart: Row[]
}

// Scaled to the list, so a two-place gap in a list of four still counts
export const closeGap = (n: number) => Math.max(1, Math.round(n / 8))
export const farGap = (n: number) => Math.max(2, Math.ceil(n / 3))

// Spearman's rank correlation (-1 to 1), mapped to 0–100: identical orders score 100, exactly
// reversed ones 0, and unrelated ones land around 50.
export function scoreOf(a: string[], b: string[]): number {
  const n = a.length
  if (n < 2) return 100
  const d2 = a.reduce((s, id, i) => s + (i - b.indexOf(id)) ** 2, 0)
  return Math.round((1 - (6 * d2) / (n * (n * n - 1)) + 1) * 50)
}

export const verdictOf = (score: number) =>
  score >= 85 ? 'Very much on the same page'
  : score >= 70 ? 'Mostly on the same page'
  : score >= 50 ? 'Some common ground'
  : 'Pulling in different directions'

export function compare(plan: Plan): Comparison | null {
  const [ra, rb] = plan.ranks
  if (!ra || !rb) return null
  const n = plan.items.length

  const rows: Row[] = plan.items.map((item) => {
    const a = ra.indexOf(item.id) + 1
    const b = rb.indexOf(item.id) + 1
    return { item, a, b, gap: Math.abs(a - b), avg: (a + b) / 2 }
  })
  // Ties on the average go to whichever someone ranked highest
  rows.sort((x, y) => x.avg - y.avg || Math.min(x.a, x.b) - Math.min(y.a, y.b))

  const score = scoreOf(ra, rb)
  const close = closeGap(n)
  const far = farGap(n)
  // "Shared" means both of you rate it: not first for one and last for the other, and not something
  // you agree is unimportant
  const upper = (r: Row) => r.avg <= (n + 1) / 2
  const sharedTop = rows.filter((r) => r.gap < far && upper(r)).slice(0, 3)

  return {
    rows,
    score,
    verdict: verdictOf(score),
    close,
    far,
    sharedTop,
    aligned: rows.filter((r) => r.gap <= close && upper(r) && !sharedTop.includes(r)),
    apart: rows.filter((r) => r.gap >= far).sort((x, y) => y.gap - x.gap),
  }
}

// Questions for the biggest gaps, rotated so the list doesn't read like a form
const GAP_QUESTIONS = [
  (hi: string, lo: string) => `${hi}, what’s making this feel important right now? ${lo}, what would need to change for it to matter more to you?`,
  () => 'What would this look like day to day for each of you?',
  (hi: string, lo: string) => `Is there a smaller version of this that ${hi} would be happy with and ${lo} would be glad to support?`,
  () => 'Is this about the thing itself, or something underneath it?',
]
export const gapQuestion = (i: number, hi: string, lo: string) => GAP_QUESTIONS[i % GAP_QUESTIONS.length](hi, lo)

/* ─── By area of life ──────────────────────────────────────── */

export type CategoryRow = {
  cat: number
  items: Item[]
  // How highly each person ranked this area on average: 1 is everything at the top, 0 at the bottom
  weight: [number, number]
}

export type CategorySummary = {
  rows: CategoryRow[] // most important to the two of you first
  leans: [CategoryRow | null, CategoryRow | null] // where each person leans more than the other
  closest: CategoryRow | null
}

export function byCategory(plan: Plan): CategorySummary | null {
  const [ra, rb] = plan.ranks
  if (!ra || !rb) return null
  const n = plan.items.length
  const weight = (rank: string[], items: Item[]) =>
    n > 1 ? items.reduce((sum, i) => sum + (n - 1 - rank.indexOf(i.id)) / (n - 1), 0) / items.length : 1

  const rows: CategoryRow[] = CATEGORIES.map((_, cat) => plan.items.filter((i) => (i.cat ?? OTHER) === cat))
    .map((items, cat) => ({ cat, items, weight: (items.length ? [weight(ra, items), weight(rb, items)] : [0, 0]) as [number, number] }))
    .filter((r) => r.items.length > 0)
    .sort((x, y) => y.weight[0] + y.weight[1] - (x.weight[0] + x.weight[1]))

  // A lean only counts if it's a real difference, not a rounding wobble. "Other" isn't an area
  // anyone leans towards, so it never gets named.
  const gap = (r: CategoryRow) => r.weight[0] - r.weight[1]
  const named = rows.filter((r) => r.cat !== OTHER)
  const byGap = [...named].sort((x, y) => gap(y) - gap(x))
  const first = byGap[0]
  const last = byGap[byGap.length - 1]
  return {
    rows,
    leans: [first && gap(first) > 0.15 ? first : null, last && gap(last) < -0.15 ? last : null],
    closest: named.length > 1 ? [...named].sort((x, y) => Math.abs(gap(x)) - Math.abs(gap(y)))[0] : null,
  }
}
