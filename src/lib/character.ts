// A character is a handful of small choices, stored as one base-36 digit each behind a 'c', so it
// adds about ten letters to the link. engine.ts turns one into a 3D figure.

export const SKIN = ['#eabd9d', '#d39a6e', '#b07a52', '#8a5a3b', '#f6d7c3', '#69432d']
export const HAIR_COLOUR = ['#2b2220', '#5a3825', '#b5532a', '#dcae4f', '#d9d4cc', '#e86a9a', '#8d8a88', '#3f7f8c']
export const ACCENT = ['#ffffff', '#1d2f4a', '#e8604c', '#3f7d5a', '#7a5bc4', '#e88fb0', '#c08a4a', '#2b2b2e']

export const PARTS = [
  { key: 'skin', label: 'Skin', group: 'Face', options: ['Light', 'Tan', 'Brown', 'Dark brown', 'Fair', 'Deepest brown'], colours: SKIN },
  { key: 'hair', label: 'Hair', group: 'Hair', options: ['Bald', 'Short', 'Long', 'Bun', 'Curls', 'Bob', 'Spikes', 'Ponytail', 'Afro', 'Quiff'] },
  { key: 'hairColour', label: 'Hair colour', group: 'Hair', options: ['Black', 'Brown', 'Red', 'Blonde', 'White', 'Pink', 'Grey', 'Teal'], colours: HAIR_COLOUR },
  { key: 'glasses', label: 'Glasses', group: 'Face', options: ['None', 'Round', 'Sunglasses', 'Square'] },
  { key: 'beard', label: 'Facial hair', group: 'Face', options: ['None', 'Beard', 'Moustache'] },
  { key: 'hat', label: 'On your head', group: 'Hair', options: ['Nothing', 'Beanie', 'Cap', 'Wide brim', 'Headphones', 'Flower'] },
  { key: 'outfit', label: 'Outfit', group: 'Clothes', options: ['T-shirt', 'Hoodie', 'Overalls', 'Dress', 'Stripes', 'Collared shirt'] },
  { key: 'accent', label: 'Second colour', group: 'Clothes', options: ['White', 'Navy', 'Coral', 'Green', 'Purple', 'Pink', 'Tan', 'Black'], colours: ACCENT },
] as const satisfies readonly { key: string; label: string; group: string; options: readonly string[]; colours?: readonly string[] }[]

export type PartKey = (typeof PARTS)[number]['key']
export type Character = Record<PartKey, number>

export const encodeCharacter = (c: Character) => 'c' + PARTS.map((p) => c[p.key].toString(36)).join('')

export function decodeCharacter(code: unknown): Character | null {
  if (typeof code !== 'string') return null
  if (/^\d{5}$/.test(code)) return fromAlign(code)
  if (code[0] !== 'c' || code.length !== PARTS.length + 1) return null
  const values = [...code.slice(1)].map((d) => parseInt(d, 36))
  if (values.some((v, i) => !(v >= 0 && v < PARTS[i].options.length))) return null
  return Object.fromEntries(PARTS.map((p, i) => [p.key, values[i]])) as Character
}

// Links made when this was called Align carry a five-digit flat avatar: skin, hair, hair colour,
// one extra and a shirt colour. The first seven hairstyles kept their order, so they carry over.
function fromAlign(code: string): Character | null {
  const [skin, hair, hairColour, extra, colour] = [...code].map(Number)
  if (skin > 3 || hair > 6 || hairColour > 5 || extra > 4 || colour > 5) return null
  return { skin, hair, hairColour, glasses: extra < 3 ? extra : 0, beard: extra >= 3 ? extra - 2 : 0, hat: 0, outfit: 0, accent: [1, 5, 3, 6, 4, 1][colour] }
}

export function randomCharacter(rand: () => number = Math.random): Character {
  const pick = <T,>(from: readonly T[]) => from[Math.floor(rand() * from.length)]
  return {
    skin: Math.floor(rand() * SKIN.length),
    hair: 1 + Math.floor(rand() * 9),
    hairColour: pick([0, 0, 1, 1, 2, 3, 4, 5, 6, 7]),
    // Mostly bare faces and heads. Sunglasses hide the eyes, so they're only ever chosen.
    glasses: pick([0, 0, 0, 1, 3]),
    beard: pick([0, 0, 0, 0, 1, 2]),
    hat: pick([0, 0, 0, 0, 1, 2, 3, 4, 5]),
    outfit: Math.floor(rand() * 6),
    accent: Math.floor(rand() * ACCENT.length),
  }
}

// Anyone who hasn't made one still gets a character, picked from their name so it stays the same.
// Nothing here guesses at a beard or a dress from a name.
export function characterFromName(name: string): Character {
  let seed = 7
  for (const ch of name.trim().toLowerCase()) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 4; i++) rand() // short names start out nearly alike
  const c = randomCharacter(rand)
  return { ...c, beard: 0, outfit: [0, 1, 2, 4, 5][c.outfit % 5] }
}
