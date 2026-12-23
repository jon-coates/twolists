import { describe, expect, it, vi } from 'vitest'
import { sentences } from '@/lib/ai'

vi.mock('server-only', () => ({}))

describe('a drafted decision', () => {
  it('ends on a whole sentence when it’s too long', () => {
    expect(sentences('We’ll save. We’ll talk in March about the trip.', 20)).toBe('We’ll save.')
    expect(sentences('We’ll save. We’ll talk.', 11)).toBe('We’ll save.')
    expect(sentences('We’ll save. We’ll talk.', 40)).toBe('We’ll save. We’ll talk.')
    expect(sentences('We’ll save some money every month', 12)).toBe('')
  })
})
