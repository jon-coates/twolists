// A character is a simple figure of a person, dressed in their colour, made from a handful of small
// choices. Each choice is one base-36 digit behind a 'p', so it adds ten letters to the link.
// figure.ts turns one into 3D.

export const SKIN = ['#f6d7c3', '#eabd9d', '#d39a6e', '#b07a52', '#8a5a3b', '#69432d']
export const HAIR_COLOUR = ['#3b2f2c', '#5a3825', '#b5532a', '#dcae4f', '#8d8a88', '#dedad3', '#e86a9a']
export const ACCENT = ['#2d4f86', '#f0654f', '#7a5bc4', '#f08bb4', '#3c3c40', '#fffaf0']

export const PARTS = [
  { key: 'body', label: 'Shape', group: 'Clothes', options: ['Medium', 'Tall', 'Round'] },
  { key: 'skin', label: 'Skin', group: 'Face', options: ['Fair', 'Light', 'Tan', 'Brown', 'Dark brown', 'Deepest brown'], colours: SKIN },
  { key: 'hair', label: 'Hair', group: 'Hair', options: ['Bald', 'Short', 'Swept', 'Bob', 'Long', 'Bun', 'Curls', 'Afro'] },
  { key: 'hairColour', label: 'Hair colour', group: 'Hair', options: ['Black', 'Brown', 'Red', 'Blonde', 'Grey', 'White', 'Pink'], colours: HAIR_COLOUR },
  { key: 'glasses', label: 'Glasses', group: 'Face', options: ['No glasses', 'Round glasses', 'Sunglasses'] },
  { key: 'beard', label: 'Facial hair', group: 'Face', options: ['No facial hair', 'Beard', 'Moustache'] },
  { key: 'hat', label: 'On your head', group: 'Hair', options: ['Nothing', 'Beanie', 'Cap', 'Flower'] },
  { key: 'outfit', label: 'Top', group: 'Clothes', options: ['Plain', 'Stripes', 'Spots', 'Colour block'] },
  { key: 'accent', label: 'Second colour', group: 'Clothes', options: ['Navy', 'Coral', 'Purple', 'Pink', 'Black', 'Cream'], colours: ACCENT },
] as const satisfies readonly { key: string; label: string; group: string; options: readonly string[]; colours?: readonly string[] }[]

export type PartKey = (typeof PARTS)[number]['key']
export type Character = Record<PartKey, number>

export const encodeCharacter = (c: Character) => 'p' + PARTS.map((p) => c[p.key].toString(36)).join('')

// The first people had more to choose from. Each of their choices becomes the closest one here.
const FIRST: [PartKey, number[]][] = [
  ['skin', [1, 2, 3, 4, 0, 5]],
  ['hair', [0, 1, 4, 5, 6, 3, 1, 4, 7, 2]],
  ['hairColour', [0, 1, 2, 3, 5, 6, 4, 0]],
  ['glasses', [0, 1, 2, 1]],
  ['beard', [0, 1, 2]],
  ['hat', [0, 1, 2, 2, 0, 3]],
  ['outfit', [0, 0, 3, 0, 1, 0]],
  ['accent', [5, 0, 1, 0, 2, 3, 5, 4]],
]

export function decodeCharacter(code: unknown): Character | null {
  if (typeof code !== 'string') return null
  if (/^\d{5}$/.test(code)) return fromAlign(code)
  // For a short while everyone was a furry creature. Those links open with a person picked from the
  // code, so it's the same one every time.
  if (/^m[0-9a-z]{8}$/.test(code)) return characterFromName(code)
  const digits = [...code.slice(1)].map((d) => parseInt(d, 36))
  if (code[0] === 'c' && digits.length === FIRST.length) {
    if (digits.some((v, i) => FIRST[i][1][v] === undefined)) return null
    return { body: 0, ...Object.fromEntries(FIRST.map(([key, to], i) => [key, to[digits[i]]])) } as Character
  }
  if (code[0] !== 'p' || digits.length !== PARTS.length) return null
  if (digits.some((v, i) => !(v >= 0 && v < PARTS[i].options.length))) return null
  return Object.fromEntries(PARTS.map((p, i) => [p.key, digits[i]])) as Character
}

// Links made when this was called Align carry a five-digit flat avatar: skin, hair, hair colour,
// one extra and a shirt colour
function fromAlign(code: string): Character | null {
  const [skin, hair, hairColour, extra, colour] = [...code].map(Number)
  if (skin > 3 || hair > 6 || hairColour > 5 || extra > 4 || colour > 5) return null
  return decodeCharacter('c' + [skin, hair, hairColour, extra < 3 ? extra : 0, extra >= 3 ? extra - 2 : 0, 0, 0, [1, 5, 3, 6, 4, 1][colour]].join(''))
}

export function randomCharacter(rand: () => number = Math.random): Character {
  const pick = (from: readonly number[]) => from[Math.floor(rand() * from.length)]
  return {
    body: pick([0, 0, 1, 2]),
    skin: Math.floor(rand() * SKIN.length),
    hair: 1 + Math.floor(rand() * 7),
    hairColour: pick([0, 0, 1, 1, 2, 3, 4, 5, 6]),
    // Mostly bare faces and heads. Sunglasses hide the eyes, so they're only ever chosen.
    glasses: pick([0, 0, 0, 1]),
    beard: pick([0, 0, 0, 0, 1, 2]),
    hat: pick([0, 0, 0, 0, 0, 1, 2, 3]),
    outfit: Math.floor(rand() * 4),
    accent: Math.floor(rand() * ACCENT.length),
  }
}

// Anyone who hasn't made one still gets a character, picked from their name so it stays the same.
// Nothing here guesses at a beard from a name.
export function characterFromName(name: string): Character {
  let seed = 7
  for (const ch of name.trim().toLowerCase()) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 4; i++) rand() // short names start out nearly alike
  return { ...randomCharacter(rand), beard: 0 }
}
