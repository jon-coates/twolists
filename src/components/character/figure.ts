// Builds a creature: a soft body in its person's colour, a face that slides around it, and bendy
// arms and legs. There are no model files; every part is made here from the choices in
// character.ts. Feet stand at y = 0, the hips are at HIP, and it faces +z.

import * as THREE from 'three'
import { ACCENT, type Character } from '@/lib/character'
import type { Person } from '@/lib/plan'
import { coat, thickness, type CoatKind, type Moving } from './coat'
import { band, dome, makeShape, skin, type Shape } from './shape'

export const HIP = 0.36
export const PERSON_COLOUR = ['#ffd21f', '#43a5f5'] as const
const LIMB = ['#ffc814', '#2b8de2'] as const
const MYSTERY = ['#ffe08a', '#b4dafb'] as const
const INK = '#1d1a19'
const COATS: CoatKind[] = ['fluffy', 'velvet', 'smooth', 'wool']

export type Eye = { root: THREE.Group; pupil: THREE.Object3D; upper?: THREE.Object3D; lower?: THREE.Object3D; brow?: THREE.Mesh; r: number }
// Something that wobbles after the body has stopped
export type Wobbly = { o: THREE.Group; rest: THREE.Quaternion; loose: number }

export type Figure = {
  root: THREE.Group
  body: THREE.Group
  shape: Shape
  coat: number // how thick it is
  face: { turn: THREE.Group; slide: THREE.Group; sleepy: boolean }
  arms: [Limb, Limb]
  legs: [Limb, Limb]
  hands: [THREE.Mesh, THREE.Mesh]
  feet: [THREE.Mesh, THREE.Mesh]
  shoulders: [THREE.Vector3, THREE.Vector3]
  eyes: Eye[]
  smile?: THREE.Object3D
  mouth?: THREE.Group // open, for talking and being pleased
  wobbly: Wobbly[]
  moving: Moving
}

const ball = (r: number, detail = 24) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7))
const pill = (r: number, length: number) => new THREE.CapsuleGeometry(r, length, 8, 18)

/* ─── Bendy arms and legs ──────────────────────────────────── */

const RINGS = 9
const SIDES = 10
export class Limb {
  mesh: THREE.Mesh
  constructor(material: THREE.Material, private r: number) {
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
  // From one point to another by way of a third, which it bends towards
  set(from: THREE.Vector3, bend: THREE.Vector3, to: THREE.Vector3) {
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute
    const nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute
    const p = new THREE.Vector3(), along = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3()
    for (let i = 0; i < RINGS; i++) {
      const t = i / (RINGS - 1)
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
      p.set(0, 0, 0).addScaledVector(from, a).addScaledVector(bend, b).addScaledVector(to, c)
      along.set(0, 0, 0).addScaledVector(from, -2 * (1 - t)).addScaledVector(bend, 2 - 4 * t).addScaledVector(to, 2 * t).normalize()
      u.set(0, 0, 1)
      if (Math.abs(along.z) > 0.9) u.set(1, 0, 0)
      u.cross(along).normalize()
      v.crossVectors(along, u)
      for (let j = 0; j < SIDES; j++) {
        const w = (j / SIDES) * Math.PI * 2
        n.set(0, 0, 0).addScaledVector(u, Math.cos(w)).addScaledVector(v, Math.sin(w))
        nor.setXYZ(i * SIDES + j, n.x, n.y, n.z)
        pos.setXYZ(i * SIDES + j, p.x + n.x * this.r, p.y + n.y * this.r, p.z + n.z * this.r)
      }
    }
    pos.needsUpdate = nor.needsUpdate = true
  }
}

/* ─── The creature ─────────────────────────────────────────── */

export function buildFigure(c: Character, person: Person, mystery = false): Figure {
  const plain = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o })
  const colour = mystery ? MYSTERY[person] : PERSON_COLOUR[person]
  const second = ACCENT[c.accent]
  const kind: CoatKind = mystery ? 'velvet' : COATS[c.coat]
  const shape = makeShape(mystery ? 5 : c.body)
  const thick = thickness(kind)
  const moving: Moving = { sway: { value: new THREE.Vector3() }, face: { value: shape.at(shape.face - 0.12, 0) } }

  const limbs = plain(mystery ? colour : LIMB[person], { roughness: 0.7 })
  const accent = plain(second, { side: THREE.DoubleSide })
  const ink = plain(INK, { roughness: 0.15 })
  const white = plain('#ffffff', { roughness: 0.18 })
  const bone = plain('#fff6e0', { roughness: 0.4 })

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
  const body = group(root, [0, HIP, 0])
  body.add(coat(skin(shape, kind === 'wool'), { kind, colour, second, pattern: mystery ? 0 : c.pattern, moving }))

  /* Arms, legs, hands and feet */
  const arms = [0, 1].map(() => new Limb(limbs, 0.075)) as [Limb, Limb]
  const legs = [0, 1].map(() => new Limb(limbs, 0.09)) as [Limb, Limb]
  arms.forEach((l) => body.add(l.mesh))
  legs.forEach((l) => root.add(l.mesh))
  const hands = [0, 1].map(() => add(body, ball(0.135), limbs)) as Figure['hands']
  const shoes = mystery ? limbs : accent
  const feet = [0, 1].map(() => add(root, ball(0.19).scale(1, 0.62, 1.35), shoes)) as Figure['feet']
  const shoulderY = Math.min(shape.face - 0.36, 0.72)
  const shoulders = [-1, 1].map((s) => shape.at(shoulderY, s * (Math.PI / 2 - 0.22), -0.04)) as Figure['shoulders']

  /* The face */
  const turn = group(body)
  const slide = group(turn)
  const eyes: Eye[] = []
  const wobbly: Wobbly[] = []
  let smile: THREE.Object3D | undefined
  let mouth: THREE.Group | undefined
  const nearFace = thick * 0.3

  if (!mystery) {
    const lidColour = plain(LIMB[person], { roughness: 0.75, side: THREE.DoubleSide })
    const beady = c.eyes === 3
    const layout: [x: number, y: number, r: number][] = c.eyes === 1 ? [[0, 0.04, 0.27]] : c.eyes === 2 ? [[-0.29, -0.03, 0.145], [0, 0.17, 0.165], [0.29, -0.03, 0.145]] : beady ? [[-0.23, 0, 0.075], [0.23, 0, 0.075]] : [[-0.195, 0, 0.19], [0.195, 0, 0.19]]
    for (const [x, dy, r] of layout) {
      const y = shape.face + dy
      const angle = Math.asin(THREE.MathUtils.clamp(x / (shape.out(y, 0) + 0.02), -0.9, 0.9))
      const eye = group(slide, shape.at(y, angle, nearFace + (beady ? 0 : -r * 0.18)))
      eye.rotation.y = angle * 0.55
      const pupil = group(eye)
      let upper: THREE.Group | undefined
      let lower: THREE.Group | undefined
      if (beady) {
        add(pupil, ball(r), ink)
        add(pupil, ball(r * 0.3, 12), white, [r * 0.3, r * 0.42, r * 0.78])
      } else {
        add(eye, ball(r, 32), white)
        // Painted onto the eyeball, so looking around is only a turn
        const cap = (size: number, out: number, m: THREE.Material) => add(pupil, new THREE.SphereGeometry(r * out, 28, 10, 0, Math.PI * 2, 0, size).rotateX(Math.PI / 2), m)
        cap(0.68, 1.012, ink)
        add(pupil, ball(r * 0.17, 12), white, [r * 0.27, r * 0.33, r * 0.93], { scale: [1, 1, 0.5] })
        add(pupil, ball(r * 0.08, 10), white, [-r * 0.2, -r * 0.24, r * 0.97], { scale: [1, 1, 0.5] })
        const lid = (up: 1 | -1) => {
          const g = group(eye)
          const half = new THREE.SphereGeometry(r * 1.07, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)
          if (up === -1) half.rotateX(Math.PI)
          add(g, half, lidColour)
          if (up === 1) add(g, new THREE.TorusGeometry(r * 1.07, 0.013, 8, 40), ink, [0, 0, 0], { rotate: [Math.PI / 2, 0, 0] })
          return g
        }
        upper = lid(1)
        lower = lid(-1)
      }
      const brow = add(slide, pill(0.026, 0.13), ink, shape.at(y + r + 0.1, angle, nearFace + 0.03), { rotate: [0, angle, Math.PI / 2 - Math.sign(x) * 0.12] })
      brow.visible = false
      eyes.push({ root: eye, pupil, upper, lower, brow, r })
    }

    const lowest = Math.min(...layout.map(([, y, r]) => y - r))
    const mouthY = shape.face + (beady ? -0.2 : Math.min(-0.27, lowest - 0.09))
    const front = shape.at(mouthY, 0, nearFace + 0.012)
    const s = group(slide, front)
    smile = s
    add(s, new THREE.TorusGeometry(0.115, 0.02, 10, 28, Math.PI * 0.8), ink, [0, 0.07, 0], { rotate: [0, 0, Math.PI * 1.1] })
    mouth = group(slide, front)
    mouth.visible = false
    add(mouth, ball(0.125), plain('#6b2226', { roughness: 0.6 }), [0, 0, 0], { scale: [1.1, 0.95, 0.3] })
    add(mouth, ball(0.08), plain('#f27f7c'), [0, -0.05, 0.016], { scale: [1.05, 0.55, 0.32] })
    const tooth = (parent: THREE.Object3D, x: number, y: number, w: number, h: number) => add(parent, pill(w, h), bone, [x, y, 0.028], { scale: [1, 1, 0.6] })
    for (const [m, dy] of [[s, 0], [mouth, 0.1]] as const) {
      if (c.mouth === 1) tooth(m, 0.045, -0.065 + dy, 0.032, 0.035)
      if (c.mouth === 2) for (const x of [-0.075, 0.075]) add(m, new THREE.ConeGeometry(0.032, 0.1, 14), bone, [x, dy ? 0.06 : -0.045, 0.028], { rotate: [Math.PI, 0, 0], scale: [1, 1, 0.7] })
      if (c.mouth === 4) for (const x of [-0.034, 0.034]) tooth(m, x, -0.075 + dy, 0.031, 0.045)
    }
    s.scale.setScalar(1.35)
    if (c.mouth === 3) add(s, ball(0.066), plain('#f27f7c'), [0.035, -0.095, 0.02], { scale: [0.85, 1.15, 0.45] })
    if (kind === 'smooth' || kind === 'velvet')
      for (const x of [-1, 1]) add(slide, ball(0.085), plain('#f0605c', { transparent: true, opacity: 0.4, roughness: 0.9 }), shape.at(mouthY + 0.06, x * (shape.out(mouthY, 0) < 0.6 ? 0.78 : 0.62), nearFace - 0.012), { rotate: [0, x * 0.66, 0], scale: [1.2, 0.8, 0.35] })
  }

  /* On top */
  const furry = (parent: THREE.Object3D, g: THREE.BufferGeometry, shorter = 0.5, paint: string = colour) => {
    const m = coat(g, { kind: kind === 'wool' ? 'velvet' : kind, colour: paint, shorter, moving })
    parent.add(m)
    return m
  }
  // Something stuck to the body that points partly up and partly the way the surface faces
  const stick = (y: number, angle: number, upright: number, loose: number, sink = 0.03) => {
    const g = group(body, shape.at(y, angle, -sink))
    const way = shape.facing(y, angle).lerp(new THREE.Vector3(0, 1, 0), upright).normalize()
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way)
    wobbly.push({ o: g, rest: g.quaternion.clone(), loose })
    return g
  }
  const side = Math.PI / 2
  const tip = shape.high - 0.02
  if (!mystery) {
    const hatted = c.wear === 4
    switch (c.top) {
      case 1:
        for (const s of [-1, 1]) {
          const ear = stick(shape.whereWide(0.38), s * side, 0.55, 0.5)
          const cone = new THREE.LatheGeometry([[0, -0.08], [0.2, -0.08], [0.2, 0.02], [0.13, 0.2], [0.05, 0.33], [0, 0.355]].map(([x, y]) => new THREE.Vector2(x, y)), 28)
          furry(ear, cone.scale(1, 1, 0.6), 0.45)
          add(ear, new THREE.ConeGeometry(0.105, 0.22, 24), accent, [0, 0.12, 0.1 + thick * 0.42], { rotate: [-0.2, 0, 0], scale: [1, 1, 0.35] })
        }
        break
      case 2:
        for (const s of [-1, 1]) {
          const ear = stick(shape.whereWide(0.2), s * side, 0.8, 1)
          furry(ear, pill(0.1, 0.3).translate(0, 0.2, 0), 0.4)
          add(ear, pill(0.05, 0.24), accent, [0, 0.2, 0.082 + thick * 0.4], { scale: [1, 1, 0.5] })
          if (s === 1) {
            // One flops over
            const flop = group(ear, [0, 0.38, 0])
            flop.rotation.z = -1.95
            furry(flop, pill(0.098, 0.2).translate(0, 0.12, 0), 0.4)
            add(flop, pill(0.05, 0.16), accent, [0, 0.12, 0.082 + thick * 0.4], { scale: [1, 1, 0.5] })
          } else {
            furry(ear, pill(0.098, 0.2).translate(0, 0.42, 0), 0.4)
            add(ear, pill(0.05, 0.16), accent, [0, 0.42, 0.082 + thick * 0.4], { scale: [1, 1, 0.5] })
          }
        }
        break
      case 3:
        for (const s of [-1, 1]) {
          const ear = stick(shape.whereWide(0.4), s * side, 0.35, 0.35)
          furry(ear, ball(0.19).scale(1, 1, 0.62).translate(0, 0.1, 0), 0.5)
          add(ear, ball(0.11), accent, [0, 0.11, 0.1 + thick * 0.42], { scale: [1, 1, 0.4] })
        }
        break
      case 4:
        for (const s of [-1, 1]) {
          const horn = stick(shape.whereWide(0.34), s * side, 0.45, 0.12)
          for (let i = 0; i < 9; i++) {
            const t = i / 8
            add(horn, ball(0.095 * (1 - t * 0.8), 18), bone, [s * (0.13 * Math.sin(t * 2.6)), 0.02 + t * 0.32, 0], { scale: [1, 0.75, 1] })
          }
        }
        break
      case 5:
        for (const s of [-1, 1]) {
          const stalk = stick(shape.whereWide(0.16), s * side, 0.72, 1.5)
          const l = new Limb(limbs, 0.028)
          l.set(new THREE.Vector3(), new THREE.Vector3(s * -0.03, 0.22, 0), new THREE.Vector3(s * 0.08, 0.4 + thick * 0.4, 0))
          stalk.add(l.mesh)
          add(stalk, ball(0.085), accent, [s * 0.08, 0.43 + thick * 0.4, 0])
        }
        break
      case 6:
        for (let i = 0; i < 6; i++) {
          const a = 0.62 - i * 0.31
          const y = shape.whereWide(Math.abs(Math.sin(a)) * 0.6)
          const spike = stick(Math.min(tip, y), a > 0 ? 0 : Math.PI, 0.15, 0.7, 0.06)
          add(spike, new THREE.ConeGeometry(0.1, 0.36 - Math.abs(i - 2) * 0.035 + thick * 0.6, 18), accent, [0, 0.15, 0], { scale: [0.62, 1, 1] })
        }
        break
      case 7: {
        const sprout = stick(tip, 0, 1, 1.3)
        const l = new Limb(limbs, 0.026)
        l.set(new THREE.Vector3(), new THREE.Vector3(0.03, 0.12, 0), new THREE.Vector3(0, 0.27 + thick * 0.5, 0))
        sprout.add(l.mesh)
        for (const s of [-1, 1]) add(sprout, ball(0.13).translate(0.13, 0, 0), accent, [0, 0.26 + thick * 0.5, 0], { rotate: [0, s === 1 ? 0 : Math.PI, 0.5], scale: [1.35, 0.4, 0.8] })
        break
      }
      case 8: {
        const horn = stick(shape.whereWide(0.24), 0, 0.72, 0.15)
        for (let i = 0; i < 11; i++) {
          const t = i / 10
          add(horn, new THREE.TorusGeometry(0.075 * (1 - t * 0.86), 0.034 * (1 - t * 0.6), 10, 24), accent, [0, t * 0.42 + thick * 0.4, 0], { rotate: [Math.PI / 2 + 0.22, 0, 0] })
        }
        break
      }
    }

    /* Wearing */
    const outside = thick * 0.75
    switch (c.wear) {
      case 1: {
        // Snug, so the fur puffs out above and below
        const y = shape.face - 0.48
        const snug = thick * 0.3
        body.add(new THREE.Mesh(band(shape, y - 0.1, y + 0.1, snug, 0.085), accent))
        const tail = group(body, shape.at(y, 0.55, snug + 0.09))
        tail.rotation.set(0.06, 0.55, 0.1)
        add(tail, pill(0.075, 0.24), accent, [0, -0.17, 0.01], { scale: [1.15, 1, 0.45] })
        add(tail, ball(0.09), accent, [0, 0, 0.01], { scale: [1, 1, 0.7] })
        break
      }
      case 2: {
        const tie = group(body, shape.at(shape.face - 0.5, 0, outside + 0.05))
        for (const s of [-1, 1]) add(tie, new THREE.ConeGeometry(0.115, 0.21, 20), accent, [s * 0.115, 0, 0], { rotate: [0, 0, s * Math.PI / 2], scale: [1, 1, 0.55] })
        add(tie, ball(0.058), accent, [0, 0, 0.03])
        break
      }
      case 3: {
        const frame = plain(c.accent === 0 ? INK : second, { roughness: 0.25 })
        eyes.forEach((e) => add(e.root, new THREE.TorusGeometry(Math.max(0.13, e.r + 0.045), 0.026, 12, 40), frame, [0, 0, e.r * 0.62]))
        for (let i = 1; i < eyes.length; i++) {
          const [a, b] = [eyes[i - 1], eyes[i]]
          const [p, q] = [a.root.position, b.root.position]
          const apart = Math.hypot(q.x - p.x, q.y - p.y) - Math.max(0.13, a.r + 0.045) - Math.max(0.13, b.r + 0.045)
          if (apart > 0) add(slide, pill(0.02, apart), frame, [(p.x + q.x) / 2, (p.y + q.y) / 2 + 0.02, (p.z + q.z) / 2 + a.r * 0.7], { rotate: [0, 0, Math.PI / 2 + Math.atan2(q.y - p.y, q.x - p.x)] })
        }
        break
      }
      case 4: {
        const brim = Math.min(shape.face + (c.eyes === 2 || c.eyes === 1 ? 0.4 : 0.34), shape.whereWide(shape.wide * 0.78))
        const top = shape.high + 0.14 + outside
        const wool = accent.clone()
        wool.roughness = 0.9
        body.add(new THREE.Mesh(dome(shape, brim, top, outside + 0.05), wool))
        const cuff = new THREE.CatmullRomCurve3(Array.from({ length: 32 }, (_, i) => {
          const a = (i / 32) * Math.PI * 2
          return shape.at(brim, a, outside + 0.06)
        }), true)
        add(body, new THREE.TubeGeometry(cuff, 96, 0.075, 12, true), wool, [0, 0.03, 0])
        add(body, ball(0.13), c.accent === 0 ? limbs : white, [shape.bend(shape.high) * 0.6, top + 0.05, 0])
        break
      }
      case 5: {
        const gold = plain('#f7bd2b', { roughness: 0.22, metalness: 0.35, side: THREE.DoubleSide })
        const crown = stick(tip, 0, 1, 0.1, 0)
        crown.rotation.z = -0.12
        const base = Math.min(0, shape.whereWide(0.2) - tip) + thick * 0.45
        add(crown, new THREE.CylinderGeometry(0.25, 0.22, 0.15, 36, 1, true), gold, [0, base + 0.09, 0])
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          add(crown, new THREE.ConeGeometry(0.075, 0.15, 14), gold, [Math.sin(a) * 0.245, base + 0.22, Math.cos(a) * 0.245], { rotate: [0, a, 0], scale: [1.3, 1, 0.5] })
          add(crown, ball(0.034, 12), accent, [Math.sin(a) * 0.25, base + 0.31, Math.cos(a) * 0.25])
        }
        break
      }
      case 6: {
        const r = shape.out(shape.face, side) + outside + 0.03
        const over = shape.high - shape.face + outside + 0.05
        const arch = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
          const t = (i / 24) * Math.PI
          return new THREE.Vector3(Math.cos(t) * r, shape.face + Math.sin(t) ** 0.8 * over, 0)
        }))
        add(body, new THREE.TubeGeometry(arch, 48, 0.045, 12), accent)
        for (const s of [-1, 1]) {
          add(body, ball(0.2), accent, [s * (r + 0.02), shape.face, 0], { scale: [0.55, 1, 1] })
          add(body, ball(0.14), ink, [s * (r + 0.075), shape.face, 0], { scale: [0.42, 1, 1] })
        }
        break
      }
      case 7: {
        const flower = stick(shape.whereWide(hatted ? 0.3 : 0.4), 0.95, 0.1, 0.4, -outside * 0.7)
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2
          add(flower, ball(0.09), accent, [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], { scale: [1, 0.45, 1] })
        }
        add(flower, ball(0.075), plain('#ffb400'), [0, 0.08, 0], { scale: [1, 0.6, 1] })
        break
      }
    }
  }

  const f: Figure = { root, body, shape, coat: thick, face: { turn, slide, sleepy: !mystery && c.eyes === 4 }, arms, legs, hands, feet, shoulders, eyes, smile, mouth, wobbly, moving }
  placeHand(f, 0, new THREE.Vector3(-0.3, 0.2, 0.1))
  placeHand(f, 1, new THREE.Vector3(0.3, 0.2, 0.1))
  placeFoot(f, 0, 0, 0)
  placeFoot(f, 1, 0, 0)
  for (const e of eyes) setEye(e, f.face.sleepy ? 0.55 : 1, 0, 0, 0)
  return f
}

/* ─── Moving the parts ─────────────────────────────────────── */

const bend = new THREE.Vector3()
const hip = new THREE.Vector3()

// Puts a hand somewhere, measured from the hips. If that's inside the body, it goes to the nearest
// place outside, so every pose works on every shape.
export function placeHand(f: Figure, i: 0 | 1, to: THREE.Vector3, further = 0) {
  const { shape } = f
  const s = i === 0 ? -1 : 1
  const middle = shape.bend(to.y)
  const angle = Math.atan2(to.x - middle, to.z)
  const least = shape.out(to.y, angle)
  if (least > 0) {
    const clear = least + 0.11 + f.coat * 0.45 + further
    const now = Math.hypot(to.x - middle, to.z)
    if (now < clear) {
      to.x = middle + Math.sin(angle) * clear
      to.z = Math.cos(angle) * clear
    }
  }
  const from = f.shoulders[i]
  const slack = Math.sqrt(Math.max(0, 0.78 ** 2 - from.distanceToSquared(to))) * 0.42
  bend.addVectors(from, to).multiplyScalar(0.5)
  bend.x += s * (slack * 0.9 + 0.1)
  bend.y -= slack * 0.55
  f.arms[i].set(from, bend, to)
  f.hands[i].position.copy(to)
}

// Feet stay where they are while the body bounces above them
export function placeFoot(f: Figure, i: 0 | 1, lift: number, forward: number, out = 0) {
  const s = i === 0 ? -1 : 1
  const spread = f.shape.wide * 0.42
  const foot = f.feet[i]
  foot.position.set(s * (spread + 0.03 + out), 0.115 + lift, 0.06 + forward)
  foot.rotation.set(lift * -0.9, s * 0.2, 0)
  hip.set(s * spread * 0.9, 0.12, 0).applyEuler(f.body.rotation).multiply(f.body.scale).add(f.body.position)
  bend.addVectors(hip, foot.position).multiplyScalar(0.5)
  bend.z += 0.06
  bend.x += s * 0.05
  f.legs[i].set(hip, bend, foot.position)
}

// `open` is 0 shut to 1, more is wide; `pleased` lifts the lower lid
export function setEye(e: Eye, open: number, pleased: number, x: number, y: number) {
  if (!e.upper || !e.lower) {
    // Beady ones have no lids, so they squash
    e.root.scale.set(1 + (1 - Math.min(1, open)) * 0.25, Math.max(0.16, Math.min(1.25, open)), 1)
    e.pupil.rotation.set(y * 0.3, x * 0.3, 0)
    return
  }
  e.pupil.rotation.set(y * 0.52, x * 0.62, 0)
  const big = Math.max(1, open)
  e.root.scale.setScalar(1 + (big - 1) * 0.35)
  // The angle above the middle of the eye that each lid comes to
  const shut = 1 - Math.min(1, open)
  const top = THREE.MathUtils.lerp(0.98, -0.32, shut) + (big - 1) * 1.2
  const bottom = THREE.MathUtils.lerp(-1.2, pleased > 0.5 ? 0.22 : -0.36, pleased > 0.5 ? Math.max(shut, pleased) : shut)
  e.upper.rotation.x = -(pleased > 0.5 ? Math.max(top, bottom + 0.05) : top)
  e.lower.rotation.x = -bottom
}

export function disposeFigure(f: Figure) {
  f.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    ;(o.material as THREE.Material).dispose()
    if (o instanceof THREE.InstancedMesh) o.dispose()
  })
}
