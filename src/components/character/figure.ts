// Builds a person out of a few bold shapes: a bell for a body, a round head sitting on it, and thin
// arms and legs. There are no model files; every part is made here from the choices in character.ts. Feet stand at
// y = 0 and it faces +z. The body and head are measured from the hips.

import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ACCENT, HAIR_COLOUR, SKIN, type Character } from '@/lib/character'
import type { Person } from '@/lib/plan'
import { flat, type Paint } from './paint'
import { makeShape, shell, type Shape } from './shape'

export const PERSON_COLOUR = ['#ffd23f', '#7cc4f8'] as const
const MYSTERY = ['#ffe9a6', '#c5e4fb'] as const
const INK = '#1d1a19'

// How far the middle of the head is above the hips
export const HEAD = 1.16
// From the hem up to where the head sits
const BODIES: { profile: [number, number][]; deep: number; hip: number }[] = [
  { profile: [[0, -0.16], [0.3, -0.16], [0.4, -0.13], [0.415, -0.05], [0.39, 0.12], [0.345, 0.35], [0.295, 0.58], [0.23, 0.74], [0.12, 0.83], [0, 0.85]], deep: 0.78, hip: 0.56 },
  { profile: [[0, -0.16], [0.22, -0.16], [0.3, -0.13], [0.315, -0.05], [0.305, 0.12], [0.29, 0.35], [0.265, 0.58], [0.215, 0.74], [0.12, 0.83], [0, 0.85]], deep: 0.8, hip: 0.74 },
  { profile: [[0, -0.18], [0.26, -0.17], [0.42, -0.1], [0.5, 0.06], [0.5, 0.24], [0.44, 0.45], [0.35, 0.62], [0.24, 0.75], [0.12, 0.83], [0, 0.85]], deep: 0.82, hip: 0.5 },
]
const SKULL: [number, number][] = [[0, -0.34], [0.13, -0.322], [0.24, -0.25], [0.315, -0.12], [0.335, 0.02], [0.31, 0.15], [0.24, 0.255], [0.13, 0.32], [0, 0.34]]
// The same on top, then straight down, for hair that hangs
const HANGING: [number, number][] = [[0.4, -0.6], [0.385, -0.4], [0.36, -0.2], [0.337, 0], [0.31, 0.15], [0.24, 0.255], [0.13, 0.32], [0, 0.34]]

export type Eye = { root: THREE.Group; brow: THREE.Mesh; browY: number }
// Something that wobbles after the body has stopped
export type Wobbly = { o: THREE.Group; rest: THREE.Quaternion; loose: number }

export type Figure = {
  root: THREE.Group
  body: THREE.Group
  head: THREE.Group
  shape: Shape
  hip: number
  arms: [Limb, Limb]
  legs: [Limb, Limb]
  hands: [THREE.Object3D, THREE.Object3D]
  feet: [THREE.Object3D, THREE.Object3D]
  shoulders: [THREE.Vector3, THREE.Vector3]
  eyes: Eye[]
  smile?: THREE.Object3D
  mouth?: THREE.Group // open, for talking and being pleased
  wobbly: Wobbly[]
}

const ball = (r: number, detail = 22) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7))
const pill = (r: number, length: number) => new THREE.CapsuleGeometry(r, length, 6, 14)

/* ─── Arms and legs ────────────────────────────────────────── */

const RINGS = 15
const SIDES = 14
const [p, q, along, u, v, n] = Array.from({ length: 6 }, () => new THREE.Vector3())
export class Limb {
  mesh: THREE.Mesh
  // Thicker at the top than the end
  constructor(material: THREE.Material, private top: number, private end: number) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3))
    const index: number[] = []
    for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) {
      const [a, b, c, d] = [i * SIDES + j, i * SIDES + ((j + 1) % SIDES), (i + 1) * SIDES + ((j + 1) % SIDES), (i + 1) * SIDES + j]
      index.push(a, b, c, a, c, d)
    }
    g.setIndex(index)
    this.mesh = new THREE.Mesh(g, material)
    this.mesh.frustumCulled = false
  }
  // From one point to another by way of a joint, which is slightly rounded
  set(from: THREE.Vector3, joint: THREE.Vector3, to: THREE.Vector3) {
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute
    const nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute
    const place = (t: number, into: THREE.Vector3) => {
      const soft = 0.4 // how much of each half is in the bend
      if (t < 0.3) return into.lerpVectors(from, joint, (t / 0.3) * (1 - soft))
      if (t > 0.7) return into.lerpVectors(to, joint, ((1 - t) / 0.3) * (1 - soft))
      const k = (t - 0.3) / 0.4
      return into.copy(joint).multiplyScalar(1 - soft * ((1 - k) ** 2 + k * k)).addScaledVector(from, soft * (1 - k) ** 2).addScaledVector(to, soft * k * k)
    }
    for (let i = 0; i < RINGS; i++) {
      const t = i / (RINGS - 1)
      place(Math.max(0, t - 0.02), q)
      place(Math.min(1, t + 0.02), along).sub(q).normalize()
      place(t, p)
      u.set(0, 0, 1)
      if (Math.abs(along.z) > 0.85) u.set(0, 1, 0)
      u.cross(along).normalize()
      v.crossVectors(along, u)
      const r = this.top + (this.end - this.top) * t
      for (let j = 0; j < SIDES; j++) {
        const w = (j / SIDES) * Math.PI * 2
        n.set(0, 0, 0).addScaledVector(u, Math.cos(w)).addScaledVector(v, Math.sin(w))
        nor.setXYZ(i * SIDES + j, n.x, n.y, n.z)
        pos.setXYZ(i * SIDES + j, p.x + n.x * r, p.y + n.y * r, p.z + n.z * r)
      }
    }
    pos.needsUpdate = nor.needsUpdate = true
  }
}

const middle = new THREE.Vector3()
const line = new THREE.Vector3()
const way = new THREE.Vector3()
// Where the elbow or knee goes, for two halves of the same length. It bends towards `pole`.
function jointBetween(from: THREE.Vector3, to: THREE.Vector3, half: number, pole: THREE.Vector3) {
  line.subVectors(to, from)
  const d = line.length() || 0.001
  line.divideScalar(d)
  way.copy(pole).addScaledVector(line, -pole.dot(line)).normalize()
  return middle.addVectors(from, to).multiplyScalar(0.5).addScaledVector(way, Math.sqrt(Math.max(0, half * half - (d * d) / 4)))
}

/* ─── The person ───────────────────────────────────────────── */

const { smoothstep } = THREE.MathUtils

export function buildFigure(c: Character, person: Person, mystery = false): Figure {
  const colour = mystery ? MYSTERY[person] : PERSON_COLOUR[person]
  const { profile, deep, hip } = BODIES[mystery ? 0 : c.body]
  const shape = makeShape(profile, deep)
  const skull = makeShape(SKULL, 1)

  const second = ACCENT[c.accent]
  const clothes = flat(colour, mystery ? {} : { pattern: c.outfit, second })
  // A shade darker, so an arm shows in front of the body
  const sleeves = flat(new THREE.Color(colour).multiplyScalar(mystery ? 0.93 : 0.86), { shade: false })
  const accent = flat(second, { side: THREE.DoubleSide })
  // Cream legs would vanish into the page
  const below = flat(mystery ? new THREE.Color(colour).multiplyScalar(0.86) : c.accent === 5 ? '#3c3c40' : second, { shade: false })
  const skinned = flat(mystery ? colour : SKIN[c.skin])
  const hair = flat(HAIR_COLOUR[c.hairColour], { shade: false, side: THREE.DoubleSide })
  const plain = (color: string, o: Paint = {}) => flat(color, { shade: false, ...o })
  const ink = plain(INK)

  type At = [number, number, number] | THREE.Vector3
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: At = [0, 0, 0], o: { rotate?: [number, number, number]; scale?: [number, number, number] } = {}) => {
    const m = new THREE.Mesh(geometry, material)
    if (Array.isArray(at)) m.position.set(...at)
    else m.position.copy(at)
    if (o.rotate) m.rotation.set(...o.rotate)
    if (o.scale) m.scale.set(...o.scale)
    parent.add(m)
    return m
  }
  const group = (parent: THREE.Object3D, at: At = [0, 0, 0]) => {
    const g = new THREE.Group()
    if (Array.isArray(at)) g.position.set(...at)
    else g.position.copy(at)
    parent.add(g)
    return g
  }

  const root = new THREE.Group()
  const body = group(root, [0, hip, 0])
  add(body, shell(shape), clothes)

  const arms = [0, 1].map(() => new Limb(sleeves, 0.072, 0.056)) as [Limb, Limb]
  const legs = [0, 1].map(() => new Limb(below, 0.056, 0.05)) as [Limb, Limb]
  arms.forEach((l) => body.add(l.mesh))
  legs.forEach((l) => root.add(l.mesh))
  const shoulders = [-1, 1].map((s) => new THREE.Vector3(s * (shape.out(0.6) - 0.04), 0.6, 0.02)) as Figure['shoulders']
  shoulders.forEach((at) => add(body, ball(0.072), sleeves, at))
  const hands: Figure['hands'] = [add(body, ball(0.078), skinned), add(body, ball(0.078), skinned)]
  const shoe = (s: number) => {
    const g = group(root)
    // Flat underneath
    add(g, new THREE.SphereGeometry(0.115, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), below, [0, -0.07, 0.05], { scale: [0.88, 1, 1.5] })
    g.rotation.y = s * 0.3
    return g
  }
  const feet: Figure['feet'] = [shoe(-1), shoe(1)]

  /* The head, which turns where it meets the body */
  const pivot = group(body, [0, HEAD - 0.3, 0])
  const head = group(pivot, [0, 0.3, 0])
  add(head, shell(skull), skinned)
  const eyes: Eye[] = []
  const wobbly: Wobbly[] = []
  let smile: THREE.Object3D | undefined
  let mouth: THREE.Group | undefined

  if (!mystery) {
    const eyeY = 0
    const angle = 0.37
    for (const s of [-1, 1]) {
      const eye = group(head, skull.at(eyeY, s * angle, 0))
      eye.rotation.y = s * angle
      add(eye, ball(0.037, 18), ink, [0, 0, 0], { scale: [1, 1.2, 0.3] })
      const at = skull.at(eyeY + 0.1, s * angle, 0.006)
      const brow = add(head, pill(0.014, 0.07), ink, at, { rotate: [0, s * angle, Math.PI / 2 - s * 0.14] })
      brow.visible = false
      eyes.push({ root: eye, brow, browY: at.y })
      const cheek = group(head, skull.at(-0.1, s * 0.68, 0.001))
      cheek.rotation.set(0.25, s * 0.68, 0, 'YXZ')
      add(cheek, ball(0.052), plain('#f0654f', { transparent: true, opacity: 0.42 }), [0, 0, 0], { scale: [1.1, 0.85, 0.12] })
      add(head, ball(0.062), skinned, skull.at(-0.03, s * Math.PI / 2, 0.012), { scale: [0.6, 1, 0.7] })
    }
    const front = skull.at(-0.13, 0, 0.004)
    smile = group(head, front)
    smile.rotation.x = 0.3
    add(smile, new THREE.TorusGeometry(0.075, 0.0145, 8, 24, Math.PI * 0.7), ink, [0, 0.045, 0], { rotate: [0, 0, Math.PI * 1.15] })
    mouth = group(head, front)
    mouth.rotation.x = 0.3
    mouth.visible = false
    add(mouth, ball(0.066), ink, [0, -0.01, 0], { scale: [1.1, 0.95, 0.2] })
    add(mouth, ball(0.042), plain('#f0654f'), [0, -0.034, 0.007], { scale: [1.05, 0.55, 0.2] })

    /* Hair. Each style is a shell over the head, down to a line that changes around it. Under a
       hat it stops at the brim. */
    const covered = c.hat === 1 || c.hat === 2
    const hanging = makeShape(HANGING, 1)
    // `x` is the angle round from the front: the forehead, down past the ears, then the back
    const hairline = (forehead: number, ears: number, back: number, wide = 0.98) => (a: number) => {
      const x = Math.abs(a)
      return forehead + (ears - forehead) * smoothstep(x, wide - 0.22, wide + 0.12) + (back - ears) * smoothstep(x, 1.6, 2.2)
    }
    const short = hairline(0.15, 0.03, -0.17)
    const cap = (from: (a: number) => number, grow: number, over = skull) => add(head, shell(over, { from, grow: covered ? Math.min(grow, 0.03) : grow, middle: 0 }), hair)
    // Balls over everywhere the hair grows, for curls
    const curls = (from: (a: number) => number, r: number, grow: number) => {
      const all: THREE.BufferGeometry[] = []
      for (let i = 0; i < 64; i++) {
        const y = -0.2 + ((i + 0.5) / 64) * 0.57
        const a = ((i * 2.39996) % (Math.PI * 2)) - Math.PI
        if (y < from(a) + r * 0.5 || (covered && y > 0.1)) continue
        const at = skull.at(y, a, grow)
        all.push(ball(r * (1 + ((i * 7) % 5) * 0.05), 10).translate(at.x, at.y, at.z))
      }
      if (all.length) add(head, mergeGeometries(all), hair)
      all.forEach((g) => g.dispose())
    }
    switch (c.hair) {
      case 1: cap(short, 0.05); break
      case 2:
        // Swept up and across from one side
        cap((a) => short(a) + (Math.abs(a) < 1 ? 0.05 * Math.sin(a * 1.7 - 0.4) : 0), 0.045)
        if (!covered) add(head, ball(0.2, 28), hair, [0.03, 0.31, 0.1], { rotate: [0.25, 0, 0.3], scale: [1.6, 0.72, 1.05] })
        break
      case 3: cap(hairline(0.13, -0.26, -0.3, 1), 0.075, hanging); break
      case 4: cap(hairline(0.16, -0.54, -0.58, 1.02), 0.06, hanging); break
      case 5:
        cap(short, 0.04)
        if (!covered) add(head, ball(0.175), hair, [0, 0.47, -0.04])
        break
      case 6:
        cap(short, 0.03)
        curls(short, 0.115, 0.03)
        break
      case 7:
        if (covered) curls(short, 0.13, 0.04)
        else cap(hairline(0.16, -0.06, -0.24), 0.25)
        break
    }

    /* Facial hair */
    if (c.beard === 1)
      add(head, shell(skull, {
        from: () => -0.33,
        // Round under the mouth, and up to the ears
        to: (a) => -0.175 + 0.15 * smoothstep(Math.abs(a), 0.25, 1.3),
        grow: 0.05, middle: -0.05, around: [-1.5, 1.5],
      }), hair)
    if (c.beard >= 1) for (const s of [-1, 1]) add(head, ball(0.052), hair, skull.at(-0.09, s * 0.14, 0.008), { rotate: [0.1, s * 0.14, s * -0.25], scale: [1.2, 0.42, 0.42] })

    /* Glasses */
    if (c.glasses) {
      const rim = (s: number) => skull.at(eyeY, s * 0.37, 0.035)
      for (const s of [-1, 1]) {
        const lens = group(head, rim(s))
        lens.rotation.y = s * 0.26
        if (c.glasses === 2) add(lens, ball(0.1), ink, [0, 0, 0], { scale: [1.08, 0.86, 0.2] })
        else add(lens, new THREE.TorusGeometry(0.092, 0.0155, 10, 36), ink)
        add(head, pill(0.013, 0.2), ink, [s * 0.3, 0.012, 0.16], { rotate: [Math.PI / 2, 0, s * 0.36] })
      }
      add(head, pill(0.014, 0.04), ink, [0, 0.02, rim(1).z + 0.018], { rotate: [0, 0, Math.PI / 2] })
    }

    /* On their head */
    if (covered) {
      // Lower at the back
      const edge = (a: number) => 0.12 - 0.1 * smoothstep(Math.abs(a), 1, 2.4)
      add(head, shell(skull, { from: edge, grow: 0.075, middle: 0 }), accent)
      // In a slightly different shade, so they show
      const trim = plain('#ffffff')
      trim.color.copy(accent.color).offsetHSL(0, 0, c.accent === 0 || c.accent === 4 ? 0.09 : -0.09)
      if (c.hat === 1) {
        add(head, shell(skull, { from: (a) => edge(a) - 0.03, to: (a) => edge(a) + 0.1, grow: 0.1, middle: 0.06 }), trim)
        add(head, ball(0.1), trim, [0, 0.47, 0])
      } else add(head, ball(0.24, 28), trim, [0, 0.14, 0.4], { rotate: [0.12, 0, 0], scale: [1.1, 0.085, 1] })
    }
    if (c.hat === 3) {
      const puffed = [0, 0.05, 0.07, 0.075, 0.06, 0.04, 0.13, 0.25][c.hair]
      const flower = group(head, skull.at(0.17, 0.95, puffed))
      flower.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(0.95), 0.45, Math.cos(0.95)).normalize())
      wobbly.push({ o: flower, rest: flower.quaternion.clone(), loose: 0.4 })
      const petals = plain(second)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        add(flower, ball(0.062, 14), petals, [Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08], { scale: [1, 0.45, 1] })
      }
      add(flower, ball(0.05, 14), plain('#ffb400'), [0, 0.045, 0], { scale: [1, 0.6, 1] })
    }
  }

  const f: Figure = { root, body, head: pivot, shape, hip, arms, legs, hands, feet, shoulders, eyes, smile, mouth, wobbly }
  for (const i of [0, 1] as const) {
    placeHand(f, i, new THREE.Vector3((i === 0 ? -1 : 1) * REST[0], REST[1], REST[2]))
    placeFoot(f, i, 0, 0)
  }
  return f
}

/* ─── Moving the parts ─────────────────────────────────────── */

export const REST: [number, number, number] = [0.52, 0.06, 0.1]
const ARM = 0.36 // from shoulder to elbow, and elbow to wrist
const hipAt = new THREE.Vector3()
const ankle = new THREE.Vector3()
const pole = new THREE.Vector3()

// Puts a hand somewhere, measured from the hips, as far as the arm reaches. If that's inside the
// body or head, it goes to the nearest place outside, so every pose works on everyone.
export function placeHand(f: Figure, i: 0 | 1, to: THREE.Vector3) {
  const { shape } = f
  const s = i === 0 ? -1 : 1
  const from = f.shoulders[i]
  line.subVectors(to, from)
  if (line.length() > ARM * 1.98) to.copy(from).addScaledVector(line.normalize(), ARM * 1.98)
  if (to.y < 0.76) {
    const least = shape.out(to.y) + 0.085
    const now = Math.hypot(to.x, to.z / shape.deep)
    if (now < least) {
      to.x *= least / (now || 1)
      to.z *= least / (now || 1)
    }
  } else {
    line.set(to.x, to.y - HEAD, to.z)
    if (line.length() < 0.41) to.copy(line.normalize().multiplyScalar(0.41)).setY(line.y * 0.41 + HEAD)
  }
  pole.set(s * 0.75, -0.8, -0.45)
  f.arms[i].set(from, jointBetween(from, to, ARM, pole), to)
  f.hands[i].position.copy(to)
}

// Feet stay where they are while the body bounces above them, and the knees take it up
export function placeFoot(f: Figure, i: 0 | 1, lift: number, forward: number) {
  const s = i === 0 ? -1 : 1
  const wide = f.shape.wide * 0.4
  const foot = f.feet[i]
  foot.position.set(s * (wide + 0.02), 0.07 + lift, forward)
  foot.rotation.x = Math.min(0.7, lift * 1.6)
  hipAt.set(s * wide, -0.08, 0).applyEuler(f.body.rotation).multiply(f.body.scale).add(f.body.position)
  ankle.copy(foot.position)
  ankle.y += 0.03
  pole.set(s * 0.12, 0, 1)
  f.legs[i].set(hipAt, jointBetween(hipAt, ankle, (f.hip - 0.17) / 2, pole), ankle)
}

// `open` is 0 shut to 1, more is wide. Shut eyes squash to a line.
export function setEye(e: Eye, open: number, brow: number) {
  e.root.scale.set(1 + (1 - Math.min(1, open)) * 0.4, Math.max(0.15, Math.min(1.25, open)), 1)
  e.brow.position.y = e.browY + brow * 0.022 + (open > 1.05 ? 0.012 : 0)
}

export function disposeFigure(f: Figure) {
  f.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    ;(o.material as THREE.Material).dispose()
  })
}
