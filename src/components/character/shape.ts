// Heads and bodies are smooth forms, described by how wide they are at each height. Everything else
// is placed by asking where the surface is, so any hair, hat or outfit fits any of them.

import * as THREE from 'three'

export type Shape = {
  wide: number
  low: number
  high: number
  // How far out the surface is at a height, and where it is at an angle from straight ahead
  out: (y: number) => number
  at: (y: number, angle: number, further?: number) => THREE.Vector3
  deep: number // front to back, compared with side to side
}

// `profile` runs from the bottom to the top, as [how far out, height]
export function makeShape(profile: [number, number][], deep: number, stouter = 1): Shape {
  const side = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r * stouter, y))).getPoints(160)
  const low = side[0].y
  const high = side[side.length - 1].y
  const out = (y: number) => {
    if (y <= low) return side[0].x
    if (y >= high) return side[side.length - 1].x
    let i = 1
    while (side[i].y < y) i++
    const [p, q] = [side[i - 1], side[i]]
    return Math.max(0, p.x + ((q.x - p.x) * (y - p.y)) / (q.y - p.y || 1))
  }
  return {
    low, high, out, deep,
    wide: Math.max(...side.map((p) => p.x)),
    at: (y, a, further = 0) => {
      const r = out(y)
      return new THREE.Vector3(Math.sin(a) * (r + further), y, Math.cos(a) * (r * deep + further))
    },
  }
}

// Something that covers part of the surface with a rounded edge: clothes, hair, hats and beards.
// `from` and `to` are heights, which can change with the angle round. It stands `grow` out from the
// surface, measured from a point inside at `middle`. With nothing but a shape, it's the whole skin.
export function shell(shape: Shape, o: {
  from?: (angle: number) => number
  to?: (angle: number) => number
  grow?: number
  middle?: number
  around?: [number, number] // only part of the way round
} = {}): THREE.BufferGeometry {
  const { from = () => shape.low, to = () => shape.high, grow = 0, middle = (shape.low + shape.high) / 2 } = o
  const steps = 28
  const [start, end] = o.around ?? [-Math.PI, Math.PI]
  const sides = o.around ? 40 : 56
  const points: THREE.Vector3[] = []
  const index: number[] = []
  const inside = new THREE.Vector3(0, middle, 0)
  const round = (p: number) => Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, p / 0.14)) ** 2))
  for (let j = 0; j <= sides; j++) {
    const a = start + ((end - start) * j) / sides
    const [low, high] = [from(a), to(a)]
    const ends = o.around ? round(Math.min(j, sides - j) / sides) : 1
    for (let i = 0; i <= steps; i++) {
      // Closer together towards both edges
      const p = (1 - Math.cos((i / steps) * Math.PI)) / 2
      const at = shape.at(low + (high - low) * p, a)
      const lip = Math.min(low <= shape.low ? 1 : round(p), high >= shape.high ? 1 : round(1 - p), ends)
      const out = at.clone().sub(inside).normalize()
      points.push(grow ? at.addScaledVector(out, lip * (grow + 0.012) - 0.012) : at)
    }
  }
  const row = steps + 1
  for (let j = 0; j < sides; j++) for (let i = 0; i < steps; i++) {
    const [a, b, c, d] = [j * row + i, (j + 1) * row + i, (j + 1) * row + i + 1, j * row + i + 1]
    index.push(a, b, c, a, c, d)
  }
  const g = new THREE.BufferGeometry().setFromPoints(points)
  g.setIndex(index)
  g.computeVertexNormals()
  if (!o.around) {
    // The two sides of the join are the same place, so they get the same normal
    const n = g.attributes.normal
    for (let i = 0; i < row; i++) {
      const k = sides * row + i
      const v = new THREE.Vector3(n.getX(i) + n.getX(k), n.getY(i) + n.getY(k), n.getZ(i) + n.getZ(k)).normalize()
      n.setXYZ(i, v.x, v.y, v.z)
      n.setXYZ(k, v.x, v.y, v.z)
    }
  }
  return g
}
