// The shape joining an item's place in one list to its place in the other. It leaves each list at
// full height and narrows in the middle by how far apart the two places are: the same rank is one
// solid bar, and opposite ends of the list hang by a thread.

export const PILL = 0.84 // how much of a row's height a pill fills

type Side = readonly [top: number, bottom: number]

// Between two pills at any height, measured in rows. They don't have to be in a slot, so a ribbon
// can follow one that's being dragged.
export function ribbonBetween([a1, a2]: Side, [b1, b2]: Side, n: number, width = 100): string {
  const move = (b1 + b2 - a1 - a2) / 2
  const gap = n > 1 ? Math.min(1, Math.abs(move) / (n - 1)) : 0
  const waist = PILL * Math.max(0.07, (1 - gap) ** 2.4)
  const mid = (a1 + a2 + b1 + b2) / 4
  const lean = move * 0.24 // how steeply it passes through the middle
  const at = (f: number) => (width * f).toFixed(2)
  const y = (v: number) => v.toFixed(3)
  const [m1, m2] = [mid - waist / 2, mid + waist / 2]
  return [
    `M0,${y(a1)}`,
    `C${at(0.26)},${y(a1)} ${at(0.36)},${y(m1 - lean)} ${at(0.5)},${y(m1)}`,
    `C${at(0.64)},${y(m1 + lean)} ${at(0.74)},${y(b1)} ${at(1)},${y(b1)}`,
    `L${at(1)},${y(b2)}`,
    `C${at(0.74)},${y(b2)} ${at(0.64)},${y(m2 + lean)} ${at(0.5)},${y(m2)}`,
    `C${at(0.36)},${y(m2 - lean)} ${at(0.26)},${y(a2)} 0,${y(a2)}`,
    'Z',
  ].join(' ')
}

export function ribbon(from: number, to: number, n: number, width = 100): string {
  const pad = (1 - PILL) / 2
  return ribbonBetween([from + pad, from + 1 - pad], [to + pad, to + 1 - pad], n, width)
}
