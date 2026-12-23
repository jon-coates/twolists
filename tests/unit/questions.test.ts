import { describe, expect, it } from 'vitest'
import { OCCASIONS } from '@/lib/occasions'
import { gapQuestion, ownQuestion } from '@/lib/questions'
import { EXAMPLE } from '@/lib/sample'

describe('the question under each gap', () => {
  it('is written for every built-in priority', () => {
    const texts = [...OCCASIONS.flatMap((o) => o.ideas.map((i) => i.text)), ...EXAMPLE.items.map((i) => i.text)]
    expect(texts.filter((t) => !ownQuestion(t))).toEqual([])
  })
  it('stays with its priority, wherever the gap comes in the list', () => {
    const at = (i: number) => gapQuestion('natural light', i, { name: 'Jo', place: 1 }, { name: 'Al', place: 5 })
    expect(at(0)).toContain('light')
    expect(at(2)).toBe(at(0))
  })
  it('asks the right person, whoever ranked it higher', () => {
    const jo = { name: 'Jo', place: 2 }
    const al = { name: 'Al', place: 11 }
    const q = 'Jo, what made you put this 2nd? Al, what did you put ahead of it, and why?'
    expect(gapQuestion('Somewhere for the piano', 0, jo, al)).toBe(q)
    expect(gapQuestion('Somewhere for the piano', 0, al, jo)).toBe(q)
    expect(gapQuestion('Somewhere for the piano', 1, jo, al)).toContain('9 places apart')
  })
})
