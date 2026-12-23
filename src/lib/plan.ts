// A plan is everything two people have entered. There's no database: the whole plan travels in
// the link's #fragment, which browsers never send to a server. Each turn ends by making a new link.

import { decodeCharacter, characterFromName, type Character } from './character'

export type Person = 0 | 1

// `cat` indexes CATEGORIES. Built-in ideas bring theirs; ones people type get one from the AI when
// they lock in (see /api/categorise). Undefined means it couldn't be sorted.
export type Item = { id: string; text: string; by: Person; cat?: number }

export type Plan = {
  v: 1
  goal: string
  names: [string, string]
  items: Item[]
  // Each person's order of item ids, most important first; null until they lock in
  ranks: [string[] | null, string[] | null]
  // Character codes (see character.ts); null until that person makes one
  avatars: [string | null, string | null]
  // What the two of them decided, added from the results
  note?: string
}

export type Stage = 'partner' | 'creator' | 'results'

export const LIMITS = { name: 30, goal: 80, item: 60, items: 16, minItems: 3, note: 240, dump: 2000, describe: 200 }

export const CATEGORIES = ['Home', 'Family', 'Lifestyle', 'Security', 'Career', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]
export const OTHER = CATEGORIES.length - 1

export function stageOf(plan: Plan): Stage {
  if (!plan.ranks[1]) return 'partner'
  if (!plan.ranks[0]) return 'creator'
  return 'results'
}

// Everyone has a character: the one they made, or one picked from their name
export function characterOf(plan: Plan, p: Person): Character {
  return decodeCharacter(plan.avatars[p]) ?? characterFromName(plan.names[p])
}

export function nextId(items: Item[]): string {
  const max = items.reduce((m, i) => Math.max(m, parseInt(i.id, 36) || 0), 0)
  return (max + 1).toString(36)
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const hasItem = (items: Item[], text: string) => items.some((i) => same(i.text, text))

// Adds what fits, skipping blanks and repeats
export function addItems(items: Item[], by: Person, entries: { text: string; cat?: number }[]): Item[] {
  const next = [...items]
  for (const { text, cat } of entries) {
    const t = text.trim().slice(0, LIMITS.item)
    if (!t || next.length >= LIMITS.items || hasItem(next, t)) continue
    next.push({ id: nextId(next), text: t, by, ...(cat !== undefined && { cat }) })
  }
  return next
}

/* ─── Link encoding ────────────────────────────────────────── */

// 'z' = deflate-raw compressed JSON, 'j' = plain JSON (for browsers without CompressionStream)
const toBase64Url = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url = (str: string) => {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

export async function encodePlan(plan: Plan): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(plan))
  if (typeof CompressionStream === 'function') {
    return 'z' + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')))
  }
  return 'j' + toBase64Url(json)
}

export async function decodePlan(hash: string): Promise<Plan | null> {
  try {
    const raw = hash.replace(/^#/, '')
    // The longest real plan is well under this, so anything bigger isn't one
    if (!raw || raw.length > 20_000) return null
    let bytes = fromBase64Url(raw.slice(1))
    if (raw[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'))
    else if (raw[0] !== 'j') return null
    return validatePlan(JSON.parse(new TextDecoder().decode(bytes)))
  } catch {
    return null
  }
}

// Links can be hand-edited, so check the shape and clip anything oversized
export function validatePlan(data: unknown): Plan | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  if (d.v !== 1 || !Array.isArray(d.names) || !Array.isArray(d.items) || !Array.isArray(d.ranks)) return null

  const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '')
  const names: [string, string] = [str(d.names[0], LIMITS.name), str(d.names[1], LIMITS.name)]
  if (!names[0] || !names[1]) return null

  const seen = new Set<string>()
  const items: Item[] = []
  for (const it of d.items.slice(0, LIMITS.items)) {
    const i = it as Record<string, unknown>
    const id = str(i?.id, 8)
    const text = str(i?.text, LIMITS.item).trim()
    if (!id || !text || seen.has(id)) continue
    seen.add(id)
    const cat = typeof i.cat === 'number' && Number.isInteger(i.cat) && i.cat >= 0 && i.cat < CATEGORIES.length ? i.cat : undefined
    items.push({ id, text, by: i.by === 1 ? 1 : 0, ...(cat !== undefined && { cat }) })
  }
  if (items.length === 0) return null

  // A ranking only counts if it orders exactly the current items
  const rank = (r: unknown) => {
    if (!Array.isArray(r) || r.length !== items.length) return null
    const ids = r.filter((x): x is string => typeof x === 'string' && seen.has(x))
    return new Set(ids).size === items.length ? ids : null
  }

  const av = Array.isArray(d.avatars) ? d.avatars : []
  const code = (x: unknown) => (decodeCharacter(x) ? (x as string) : null)
  const note = str(d.note, LIMITS.note).trim()

  return {
    v: 1,
    goal: str(d.goal, LIMITS.goal),
    names,
    items,
    ranks: [rank(d.ranks[0]), rank(d.ranks[1])],
    avatars: [code(av[0]), code(av[1])],
    ...(note && { note }),
  }
}
