// The shape joining an item's place in one list to its place in the other. It leaves each list at
// full height and narrows in the middle by how far apart the two places are: the same rank is one
// solid bar, and opposite ends of the list hang by a thread.

export const PILL = 11 / 13 // how much of a row's height a pill fills

type Side = readonly [top: number, bottom: number]

// Between two pills at any height, measured in rows. They don't have to be in a slot, so a ribbon
// can follow one that's being dragged.
export function ribbonBetween(a: Side, b: Side, n: number, width = 100): string {
  const y = (v: number) => v.toFixed(3)
  return ribbonPath(a, b, n)
    .map(({ op, points }) => op + points.map(([f, v]) => `${(width * f).toFixed(2)},${y(v)}`).join(' '))
    .join(' ') + ' Z'
}

// The same as steps along an outline, with 0 to 1 across, for the PDF to draw
export function ribbonPath([a1, a2]: Side, [b1, b2]: Side, n: number): { op: 'M' | 'L' | 'C'; points: [number, number][] }[] {
  const move = (b1 + b2 - a1 - a2) / 2
  const gap = n > 1 ? Math.min(1, Math.abs(move) / (n - 1)) : 0
  const waist = PILL * Math.max(0.07, (1 - gap) ** 2.4)
  const mid = (a1 + a2 + b1 + b2) / 4
  const lean = move * 0.24 // how steeply it passes through the middle
  const [m1, m2] = [mid - waist / 2, mid + waist / 2]
  return [
    { op: 'M', points: [[0, a1]] },
    { op: 'C', points: [[0.26, a1], [0.36, m1 - lean], [0.5, m1]] },
    { op: 'C', points: [[0.64, m1 + lean], [0.74, b1], [1, b1]] },
    { op: 'L', points: [[1, b2]] },
    { op: 'C', points: [[0.74, b2], [0.64, m2 + lean], [0.5, m2]] },
    { op: 'C', points: [[0.36, m2 - lean], [0.26, a2], [0, a2]] },
  ]
}

export function ribbon(from: number, to: number, n: number, width = 100): string {
  const pad = (1 - PILL) / 2
  return ribbonBetween([from + pad, from + 1 - pad], [to + pad, to + 1 - pad], n, width)
}
