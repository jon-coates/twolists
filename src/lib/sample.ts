// Made-up couples, for the home page, the example and the occasion pages. Nobody's real answers.

import type { Character } from './character'
import type { Occasion } from './occasions'
import type { Plan } from './plan'

export const YOU: Character = { body: 0, skin: 1, hair: 3, hairColour: 1, glasses: 0, beard: 0, hat: 0, outfit: 0, accent: 0 }
export const SAM: Character = { body: 1, skin: 4, hair: 6, hairColour: 0, glasses: 1, beard: 0, hat: 0, outfit: 1, accent: 0 }

export const EXAMPLE: Plan = {
  v: 1,
  goal: 'The next 5 years',
  names: ['Robin', 'Sam'],
  items: [
    { id: '1', text: 'A proper savings buffer', by: 0, cat: 3 },
    { id: '2', text: 'More time together', by: 0, cat: 1 },
    { id: '3', text: 'Paying off the car', by: 0, cat: 3 },
    { id: '4', text: 'One big trip', by: 0, cat: 2 },
    { id: '5', text: 'Living near the beach', by: 0, cat: 0 },
    { id: '6', text: 'Starting a business', by: 1, cat: 4 },
    { id: '7', text: 'Being closer to my sister', by: 1, cat: 1 },
    { id: '8', text: 'Keeping weekends free', by: 1, cat: 2 },
    { id: '9', text: 'A dog', by: 1, cat: 2 },
  ],
  ranks: [
    ['2', '1', '3', '7', '4', '8', '5', '9', '6'],
    ['2', '6', '1', '7', '8', '3', '9', '5', '4'],
  ],
  avatars: ['p035200001', 'p121001020'],
}

export function samplePlan(o: Occasion): Plan {
  const id = (i: number) => (i + 1).toString(36)
  return {
    v: 1,
    goal: o.goal,
    names: o.sample.names,
    items: o.ideas.slice(0, 6).map((idea, i) => ({ id: id(i), text: idea.text, cat: idea.cat, by: i % 2 === 0 ? 0 : 1 })),
    ranks: [o.sample.a.map(id), o.sample.b.map(id)],
    avatars: [null, null],
  }
}
