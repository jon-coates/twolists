// A character is a soft creature in its person's colour, made from a handful of small choices. Each
// choice is one base-36 digit behind an 'm', so it adds nine letters to the link. figure.ts turns
// one into 3D.

export const ACCENT = ['#fffaf0', '#1f3a5f', '#f0654f', '#7a5bc4', '#f08bb4', '#c98d54', '#2b2b2e', '#ff9f38']

export const PARTS = [
  { key: 'body', label: 'Shape', group: 'Body', options: ['Round', 'Tall', 'Pear', 'Block', 'Drop', 'Gumdrop'] },
  { key: 'coat', label: 'Coat', group: 'Body', options: ['Fluffy', 'Short fur', 'Smooth', 'Woolly'] },
  { key: 'pattern', label: 'Pattern', group: 'Body', options: ['Plain', 'Spots', 'Stripes', 'Tummy', 'Dipped', 'Patches'] },
  { key: 'accent', label: 'Second colour', group: 'Body', options: ['Cream', 'Navy', 'Coral', 'Purple', 'Pink', 'Tan', 'Black', 'Orange'], colours: ACCENT },
  { key: 'eyes', label: 'Eyes', group: 'Face', options: ['Two', 'One', 'Three', 'Beady', 'Sleepy'] },
  { key: 'mouth', label: 'Mouth', group: 'Face', options: ['Smile', 'One tooth', 'Fangs', 'Tongue out', 'Buck teeth'] },
  { key: 'top', label: 'On top', group: 'Extras', options: ['Nothing', 'Cat ears', 'Bunny ears', 'Bear ears', 'Horns', 'Antennae', 'Mohawk', 'Sprout', 'Unicorn horn'] },
  { key: 'wear', label: 'Wearing', group: 'Extras', options: ['Nothing', 'Scarf', 'Bow tie', 'Glasses', 'Beanie', 'Crown', 'Headphones', 'Flower'] },
] as const satisfies readonly { key: string; label: string; group: string; options: readonly string[]; colours?: readonly string[] }[]

export type PartKey = (typeof PARTS)[number]['key']
export type Character = Record<PartKey, number>

export const encodeCharacter = (c: Character) => 'm' + PARTS.map((p) => c[p.key].toString(36)).join('')

export function decodeCharacter(code: unknown): Character | null {
  if (typeof code !== 'string') return null
  // Older links carry a person: five digits from Align, or a 'c' and eight. They open with a
  // creature picked from that code, so it's the same one every time.
  if (/^(\d{5}|c[0-9a-z]{8})$/.test(code)) return randomCharacter(seeded(code))
  if (code[0] !== 'm' || code.length !== PARTS.length + 1) return null
  const values = [...code.slice(1)].map((d) => parseInt(d, 36))
  if (values.some((v, i) => !(v >= 0 && v < PARTS[i].options.length))) return null
  return Object.fromEntries(PARTS.map((p, i) => [p.key, values[i]])) as Character
}

export function randomCharacter(rand: () => number = Math.random): Character {
  const pick = (from: readonly number[]) => from[Math.floor(rand() * from.length)]
  return {
    body: Math.floor(rand() * 6),
    coat: pick([0, 0, 0, 1, 1, 2, 3]),
    pattern: Math.floor(rand() * 6),
    accent: Math.floor(rand() * ACCENT.length),
    eyes: pick([0, 0, 0, 1, 2, 3, 4]),
    mouth: Math.floor(rand() * 5),
    top: 1 + Math.floor(rand() * 8),
    wear: pick([0, 0, 0, 1, 2, 3, 4, 5, 6, 7]),
  }
}

// The same run of numbers every time for the same text
function seeded(text: string) {
  let seed = 7
  for (const ch of text) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 4; i++) rand() // short names start out nearly alike
  return rand
}

// Anyone who hasn't made one still gets a creature, picked from their name so it stays the same
export const characterFromName = (name: string) => randomCharacter(seeded(name.trim().toLowerCase()))
