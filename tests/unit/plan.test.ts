import { describe, expect, it } from 'vitest'
import { PARTS, characterFromName, decodeCharacter, encodeCharacter, randomCharacter } from '@/lib/character'
import { OCCASIONS, knownCategory, occasionFor } from '@/lib/occasions'
import { LIMITS, addItems, decodePlan, encodePlan, stageOf, validatePlan, type Plan } from '@/lib/plan'
import { EXAMPLE, samplePlan } from '@/lib/sample'

const b64 = (o: unknown) => '#j' + Buffer.from(JSON.stringify(o)).toString('base64url')

describe('links', () => {
  it('carry a whole plan there and back', async () => {
    const plan: Plan = { ...EXAMPLE, note: 'Save first, then the café ☕' }
    expect(await decodePlan('#' + (await encodePlan(plan)))).toEqual(plan)
  })
  it('stay short enough for a QR code, even when full', async () => {
    const items = Array.from({ length: LIMITS.items }, (_, i) => ({ id: i.toString(36), text: `Priority ${i} ${Math.random().toString(36).repeat(5)}`.slice(0, LIMITS.item), by: 0 as const, cat: 1 }))
    const ids = items.map((i) => i.id)
    const code = await encodePlan({ ...EXAMPLE, items, ranks: [ids, [...ids].reverse()], note: 'x'.repeat(LIMITS.note) })
    expect(code.length).toBeLessThan(2900)
  })
  it('that are broken come back as null', async () => {
    const good = await encodePlan(EXAMPLE)
    for (const bad of ['', '#', '#nope', '#z!!!', '#' + good.slice(0, 60), '#x' + good.slice(1), b64([]), b64({ v: 2 })]) expect(await decodePlan(bad)).toBeNull()
  })
  it('made when this was Align still open, faces and all', async () => {
    const old = {
      v: 1, goal: 'Buying a home', names: ['Jon', 'Sam'], avatars: ['13421', null],
      items: [{ id: '1', text: 'Short commute', by: 0, cat: 0 }, { id: '2', text: 'A backyard', by: 1 }, { id: '3', text: 'Low money stress', by: 0, cat: 3 }],
      ranks: [null, ['2', '1', '3']],
    }
    const plan = (await decodePlan(b64(old)))!
    expect(stageOf(plan)).toBe('creator')
    expect(plan.items).toHaveLength(3)
    expect(decodeCharacter(plan.avatars[0])).toMatchObject({ skin: 2, hair: 5, hairColour: 5, glasses: 2 })
    expect(encodeCharacter(decodeCharacter('13421')!)).toMatch(/^p/)
    expect(decodeCharacter('c01100411')).not.toBeNull() // the first Two Lists characters
  })
})

describe('validatePlan', () => {
  it('drops a ranking that doesn’t match the items', () => {
    const ranks = EXAMPLE.ranks[0]!
    expect(validatePlan({ ...EXAMPLE, ranks: [ranks.slice(1), [...ranks.slice(1), ranks[1]]] })?.ranks).toEqual([null, null])
  })
  it('clips anything oversized', () => {
    const p = validatePlan({ ...EXAMPLE, names: ['a'.repeat(99), 'b'], note: 'n'.repeat(999), items: Array.from({ length: 50 }, (_, i) => ({ id: `${i}`, text: 'x'.repeat(200) })) })!
    expect([p.names[0].length, p.items.length, p.items[0].text.length, p.note!.length]).toEqual([LIMITS.name, LIMITS.items, LIMITS.item, LIMITS.note])
  })
})

describe('addItems', () => {
  it('skips blanks and repeats, and stops when full', () => {
    const one = addItems([], 0, [{ text: ' A dog ' }, { text: 'a DOG' }, { text: '  ' }])
    expect(one).toEqual([{ id: '1', text: 'A dog', by: 0 }])
    expect(addItems(one, 1, Array.from({ length: 40 }, (_, i) => ({ text: `n${i}` })))).toHaveLength(LIMITS.items)
  })
})

describe('characters', () => {
  it('survive their code', () => {
    for (let i = 0; i < 200; i++) {
      const c = randomCharacter()
      expect(decodeCharacter(encodeCharacter(c))).toEqual(c)
    }
  })
  it('refuse a code that’s out of range', () => {
    expect(decodeCharacter('p' + 'z'.repeat(PARTS.length))).toBeNull()
    expect(decodeCharacter('m123')).toBeNull()
  })
  it('keep what they can from the first people', () => {
    expect(encodeCharacter(decodeCharacter('c43110521')!)).toBe('p005110330')
    expect(decodeCharacter('c93110521')).toBeNull()
  })
  it('open links from when everyone was a creature', () => expect(decodeCharacter('m20320231')).toEqual(decodeCharacter('m20320231')))
  it('are the same every time for a name', () => expect(characterFromName('Sam')).toEqual(characterFromName(' sam ')))
})

describe('occasions', () => {
  it('each have enough ideas, all sorted, none repeated or too long', () => {
    for (const o of OCCASIONS) {
      expect(occasionFor(o.goal.toUpperCase())).toBe(o)
      expect(o.ideas.length).toBeGreaterThanOrEqual(10)
      expect(new Set(o.ideas.map((i) => i.text)).size).toBe(o.ideas.length)
      for (const i of o.ideas) {
        expect(i.text.length).toBeLessThanOrEqual(LIMITS.item)
        expect(knownCategory(i.text)).toBe(i.cat)
      }
      expect(validatePlan(samplePlan(o))?.ranks).toEqual(samplePlan(o).ranks)
    }
  })
})
