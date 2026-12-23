import { describe, expect, it } from 'vitest'
import { ribbon } from '@/components/chart/ribbons'
import { byCategory, compare, scoreOf } from '@/lib/compare'
import type { Plan } from '@/lib/plan'
import { EXAMPLE } from '@/lib/sample'

const ids = [...'abcdefgh']
const plan = (a: string[], b: string[]): Plan => ({
  v: 1, goal: '', names: ['A', 'B'], avatars: [null, null], ranks: [a, b],
  items: ids.map((id, i) => ({ id, text: id, by: 0, cat: i % 5 })),
})

describe('score', () => {
  it('runs from 0 to 100', () => {
    expect(scoreOf(ids, ids)).toBe(100)
    expect(scoreOf(ids, [...ids].reverse())).toBe(0)
  })
  it('doesn’t depend on who goes first', () => {
    const b = [...'cabhgdef']
    expect(scoreOf(ids, b)).toBe(scoreOf(b, ids))
  })
  it('barely moves for a small swap', () => expect(scoreOf(ids, [...'abcedfgh'])).toBeGreaterThan(95))
})

describe('compare', () => {
  it('finds no gaps in the same order', () => {
    const c = compare(plan(ids, ids))!
    expect(c.apart).toEqual([])
    expect(c.sharedTop.map((r) => r.item.id)).toEqual(['a', 'b', 'c'])
  })
  it('never calls something shared when it’s a gap, or low on both lists', () => {
    const c = compare(plan(ids, [...ids].reverse()))!
    for (const r of c.sharedTop) {
      expect(r.gap).toBeLessThan(c.far)
      expect(r.avg).toBeLessThanOrEqual(4.5)
    }
    expect(c.apart[0].gap).toBe(7)
  })
  it('puts each priority in only one group, for lots of orders', () => {
    for (let i = 0; i < 300; i++) {
      const mix = () => [...ids].sort(() => Math.random() - 0.5)
      const c = compare(plan(mix(), mix()))!
      const all = [...c.sharedTop, ...c.aligned, ...c.apart].map((r) => r.item.id)
      expect(new Set(all).size).toBe(all.length)
      expect(c.score).toBeGreaterThanOrEqual(0)
      expect(c.score).toBeLessThanOrEqual(100)
    }
  })
  it('gives the example what the home page says it does', () => {
    const r = compare(EXAMPLE)!.rows.find((r) => r.item.text === 'Starting a business')!
    expect([r.a, r.b]).toEqual([9, 2])
  })
  it('needs both orders', () => expect(compare({ ...EXAMPLE, ranks: [null, EXAMPLE.ranks[1]] })).toBeNull())
})

it('never says someone leans towards “Other”', () => {
  const p = plan(ids, [...ids].reverse())
  p.items = p.items.map((i, n) => (n < 2 ? { ...i, cat: undefined } : i))
  expect(byCategory(p)!.leans.map((l) => l?.cat)).not.toContain(5)
})

it('draws ribbons that keep one shape, so they can animate between places', () => {
  const shape = (d: string) => d.replace(/-?[\d.]+/g, '#')
  expect(shape(ribbon(0, 7, 8))).toBe(shape(ribbon(3, 3, 8)))
})
