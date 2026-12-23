import { knownCategory } from '@/lib/occasions'
import type { Item } from '@/lib/plan'

// Gives each priority an area of life. Built-in ones already know theirs. For the ones people wrote,
// the server asks a decision model, and only the text goes. If it's slow or fails, they stay
// unsorted and the results say so.
export async function sortIntoAreas(items: Item[]): Promise<Item[]> {
  const known = items.map((i) => (i.cat === undefined ? { ...i, cat: knownCategory(i.text) } : i)).map(({ cat, ...i }) => (cat === undefined ? i : { ...i, cat }) as Item)
  const missing = known.filter((i) => i.cat === undefined)
  if (missing.length === 0) return known
  try {
    const res = await fetch('/api/categorise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: missing.map(({ id, text }) => ({ id, text })) }),
      signal: AbortSignal.timeout(9_000),
    })
    if (!res.ok) return known
    const { categories } = (await res.json()) as { categories: Record<string, number> }
    return known.map((i) => (i.cat === undefined && categories[i.id] !== undefined ? { ...i, cat: categories[i.id] } : i))
  } catch {
    return known
  }
}
