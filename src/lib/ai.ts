import 'server-only'
import { NextResponse } from 'next/server'

// Shared by the AI routes, which all go through OpenRouter

// The cheapest first, then one to fall back on if it's down. OPENROUTER_WRITER_MODEL takes a
// comma-separated list in the same order.
const WRITERS = (process.env.OPENROUTER_WRITER_MODEL || 'deepseek/deepseek-v4.1-flash-1214,anthropic/claude-haiku-5.5').split(',').map((m) => m.trim())
export const SORTER = process.env.OPENROUTER_MODEL || 'typesafe/jev-1.13'

// A small brake on anyone hammering the routes. It's per server instance and forgets on restart,
// so the real spending cap is the budget on the OpenRouter key.
const WINDOW = 60_000
const MOST = 20
const recent = new Map<string, number[]>()
function tooMany(ip: string) {
  const now = Date.now()
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW)
  times.push(now)
  recent.set(ip, times)
  if (recent.size > 5000) for (const [k, v] of recent) if (now - v[v.length - 1] > WINDOW) recent.delete(k)
  return times.length > MOST
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

// Checks a request is from one of this site's own pages and is a sensible size, then reads it.
// Never logs what's in it.
export async function open(req: Request): Promise<{ key: string; body: Record<string, unknown> } | { error: NextResponse }> {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) return { error: fail('Not configured', 501) }
  const origin = req.headers.get('origin')
  let host = ''
  try {
    host = origin ? new URL(origin).host : ''
  } catch {}
  if (!host || host !== req.headers.get('host')) return { error: fail('Forbidden', 403) }
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return { error: fail('Slow down', 429) }
  try {
    const raw = await req.text()
    if (raw.length > 10_000) return { error: fail('Too big', 413) }
    const body = JSON.parse(raw)
    if (!body || typeof body !== 'object') throw new Error()
    return { key, body }
  } catch {
    return { error: fail('Bad request', 400) }
  }
}

// Asks the writing model for JSON in a fixed shape
export async function write(key: string, o: { system: string; user: string; name: string; schema: object; maxTokens: number; temperature: number }): Promise<string> {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'X-Title': 'Two Lists' },
    body: JSON.stringify({
      models: WRITERS,
      // Only companies that don't keep or train on what they're sent, which rules out most free models
      provider: { data_collection: 'deny' },
      messages: [
        { role: 'system', content: o.system },
        { role: 'user', content: o.user },
      ],
      response_format: { type: 'json_schema', json_schema: { name: o.name, strict: true, schema: o.schema } },
      // No hidden thinking: a short list doesn't need it, and it would eat the token budget
      reasoning: { enabled: false },
      max_tokens: o.maxTokens,
      temperature: o.temperature,
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}`)
  const data = await res.json()
  return data?.choices?.[0]?.message?.content ?? ''
}

// Structured output should be clean JSON, but take the first object in case of any wrapping
export const firstObject = (content: string) => JSON.parse(content.match(/\{[\s\S]*\}/)?.[0] ?? '{}')

export const strings = (x: unknown, most: number, length: number): string[] =>
  (Array.isArray(x) ? x : []).filter((s): s is string => typeof s === 'string').slice(0, most).map((s) => s.slice(0, length))

export const tidy = (s: string, length: number) => s.trim().replace(/\.$/, '').slice(0, length)

// Models are fond of long dashes; this site isn't
export const plain = (s: unknown, length: number) => (typeof s === 'string' ? s.replace(/\s*—\s*/g, ', ').replace(/'/g, '’').trim().slice(0, length) : '')

// As many whole sentences as fit
export function sentences(text: string, most: number) {
  if (text.length <= most) return text
  const cut = text.slice(0, most + 1)
  return text.slice(0, Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? ')) + 1)
}
