// The body: one soft lump, described by how wide it is at each height. Everything else is placed by
// asking where the surface is, so any face, hat or scarf fits any shape.

import * as THREE from 'three'

type Spec = {
  wide: number
  high: number // the top, measured from the hips
  soft: number // 1 is an egg, less is squarer from the front
  taper: number // below 0 is heavier at the bottom
  square?: number // 2 is round from above, more is squarer
  curl?: number // how far the tip bends over
  face: number // the height of the eyes
}

const LOW = -0.1
const DEEP = 0.93 // a touch shallower than it is wide
export const SPECS: Spec[] = [
  { wide: 0.75, high: 1.44, soft: 1, taper: -0.03, face: 0.94 },
  { wide: 0.54, high: 1.74, soft: 0.62, taper: -0.04, face: 1.16 },
  { wide: 0.64, high: 1.62, soft: 0.88, taper: -0.3, face: 1.06 },
  { wide: 0.6, high: 1.46, soft: 0.36, taper: 0, square: 4.2, face: 0.96 },
  { wide: 0.7, high: 1.84, soft: 1, taper: -0.52, curl: 0.3, face: 0.9 },
  { wide: 0.67, high: 1.5, soft: 0.56, taper: -0.2, face: 0.94 },
]

export type Shape = Spec & {
  // How far out the surface is, at a height and an angle from straight ahead
  out: (y: number, angle: number) => number
  at: (y: number, angle: number, further?: number) => THREE.Vector3
  // The highest place the body is still this wide
  whereWide: (r: number) => number
  // Which way the surface faces there
  facing: (y: number, angle: number) => THREE.Vector3
  bend: (y: number) => number
}

const pow = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k

export function makeShape(which: number): Shape {
  const s = SPECS[which]
  const mid = (s.high + LOW) / 2
  const half = (s.high - LOW) / 2
  // Heights and widths up the side, to look things up in
  const N = 240
  const side = Array.from({ length: N + 1 }, (_, i) => {
    const t = (i / N) * Math.PI
    const y = -pow(Math.cos(t), s.soft)
    return [mid + y * half, s.wide * Math.sin(t) ** s.soft * (1 + s.taper * y)] as const
  })
  const wide = (y: number) => {
    if (y <= side[0][0] || y >= side[N][0]) return 0
    let i = 1
    while (side[i][0] < y) i++
    const [y0, r0] = side[i - 1]
    const [y1, r1] = side[i]
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1)
  }
  const k = s.square ?? 2
  const squared = (a: number) => (k === 2 ? 1 : (Math.abs(Math.cos(a)) ** k + Math.abs(Math.sin(a)) ** k) ** (-1 / k))
  const bend = (y: number) => (s.curl ? s.curl * Math.max(0, (y - 1.2) / (s.high - 1.2)) ** 2 : 0)
  const out = (y: number, a: number) => wide(y) * squared(a)
  const at = (y: number, a: number, further = 0) => {
    const r = out(y, a) + further
    return new THREE.Vector3(Math.sin(a) * r + bend(y), y, Math.cos(a) * r * DEEP)
  }
  return {
    ...s, out, at, bend,
    whereWide: (r) => {
      for (let i = N; i >= 0; i--) if (side[i][1] >= r) return side[i][0]
      return mid
    },
    facing: (y, a) => {
      const up = at(Math.min(s.high - 0.002, y + 0.01), a).sub(at(y - 0.01, a))
      const along = at(y, a + 0.01).sub(at(y, a - 0.01))
      return along.cross(up).normalize()
    },
  }
}

// The skin. With `woolly`, it's covered in round bumps.
export function skin(shape: Shape, woolly = false): THREE.BufferGeometry {
  const [rings, around] = woolly ? [92, 120] : [44, 56]
  const points: THREE.Vector3[] = [new THREE.Vector3(0, LOW, 0)]
  const mid = (shape.high + LOW) / 2
  const half = (shape.high - LOW) / 2
  for (let i = 1; i < rings; i++) {
    const y = mid - pow(Math.cos((i / rings) * Math.PI), shape.soft) * half
    for (let j = 0; j < around; j++) points.push(shape.at(y, (j / around) * Math.PI * 2))
  }
  points.push(new THREE.Vector3(shape.bend(shape.high), shape.high, 0))

  const index: number[] = []
  const id = (i: number, j: number) => 1 + (i - 1) * around + (j % around)
  for (let j = 0; j < around; j++) {
    index.push(0, id(1, j + 1), id(1, j))
    index.push(points.length - 1, id(rings - 1, j), id(rings - 1, j + 1))
    for (let i = 1; i < rings - 1; i++) index.push(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i + 1, j))
  }
  const g = new THREE.BufferGeometry()
  const bump = new Float32Array(points.length)
  if (woolly) {
    const curls = Array.from({ length: 190 }, (_, i) => {
      const jog = Math.sin(i * 12.9) * 0.5
      const y = LOW + ((i + 0.5 + jog) / 190) * (shape.high - LOW)
      return { at: shape.at(y, i * Math.PI * (3 - Math.sqrt(5)) + Math.sin(i * 7.7) * 0.12), r: 0.15 + 0.045 * Math.sin(i * 5.3) }
    })
    const face = shape.at(shape.face - 0.12, 0)
    points.forEach((p, i) => {
      let b = 0
      for (const c of curls) b = Math.max(b, Math.sqrt(Math.max(0, 1 - p.distanceToSquared(c.at) / (c.r * c.r))) * (c.r / 0.17))
      bump[i] = Math.min(1, b)
      const mine = new THREE.Vector3(p.x - shape.bend(p.y), (p.y - mid) * 0.7, p.z).normalize()
      // Flatter round the face
      p.addScaledVector(mine, b * 0.15 * THREE.MathUtils.smoothstep(p.distanceTo(face), 0.15, 0.6))
    })
  }
  g.setFromPoints(points)
  g.setAttribute('bump', new THREE.BufferAttribute(bump, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A band that wraps the body between two heights, for scarves
export function band(shape: Shape, from: number, to: number, grow: number, thick: number): THREE.BufferGeometry {
  return wrap(14, (p, a) => {
    const t = p * Math.PI * 2
    return shape.at((from + to) / 2 - (Math.cos(t) * (to - from)) / 2, a, grow + Math.sin(t) * thick)
  })
}

// A knitted hat: as wide as the body is at its brim, and round over the top
export function dome(shape: Shape, from: number, to: number, grow: number): THREE.BufferGeometry {
  return wrap(20, (p, a) => {
    const t = (p * Math.PI) / 2
    const ribs = 1 + Math.cos(a * 28) * 0.012
    const r = (shape.out(from, a) + grow) * Math.max(0.001, Math.cos(t)) ** 0.72 * ribs
    return new THREE.Vector3(Math.sin(a) * r + shape.bend(shape.high) * p * 0.6, from + (to - from) * Math.sin(t), Math.cos(a) * r * DEEP)
  })
}

function wrap(steps: number, point: (p: number, angle: number) => THREE.Vector3) {
  const around = 112
  const points: THREE.Vector3[] = []
  const index: number[] = []
  for (let i = 0; i <= steps; i++) for (let j = 0; j < around; j++) points.push(point(i / steps, (j / around) * Math.PI * 2))
  for (let i = 0; i < steps; i++) for (let j = 0; j < around; j++) {
    const [a, b, c, d] = [i * around + j, i * around + ((j + 1) % around), (i + 1) * around + ((j + 1) % around), (i + 1) * around + j]
    index.push(a, b, c, a, c, d)
  }
  const g = new THREE.BufferGeometry().setFromPoints(points)
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
