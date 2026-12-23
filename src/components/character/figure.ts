// Builds a character out of simple rounded shapes, like a vinyl toy. There are no model files: every
// part is made here from the choices in character.ts. Feet stand at y = 0, and the figure is about
// 2.4 units tall and faces +z.

import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ACCENT, HAIR_COLOUR, SKIN, type Character } from '@/lib/character'
import type { Person } from '@/lib/plan'

export type Figure = {
  root: THREE.Group
  body: THREE.Group // everything above the legs
  head: THREE.Group
  arms: [THREE.Group, THREE.Group]
  legs: [THREE.Group, THREE.Group]
  hands: [THREE.Mesh, THREE.Mesh]
  eyes: THREE.Group[]
  lids: THREE.Mesh[] // a curved line that stands in for a shut eye
  brows: THREE.Mesh[]
  smile?: THREE.Mesh
  mouth?: THREE.Group // open, for talking and being pleased
}

export const PERSON_COLOUR = ['#ffce24', '#4aa8f5'] as const
const MYSTERY_COLOUR = ['#ffdc7a', '#a9d6fb'] as const
const INK = '#1d1a19'
const HEAD_Y = 1.7
const HEAD_R = 0.62

/* ─── Shapes ───────────────────────────────────────────────── */

const v2 = (x: number, y: number) => new THREE.Vector2(Math.max(0, x), y)
const ball = (r: number, detail = 28) => new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7))
const pill = (r: number, length: number) => new THREE.CapsuleGeometry(r, length, 8, 20)

// A bowl over the top of the head with a rounded lip, so hair and hats have some thickness.
// `theta` is how far down from the crown it comes.
function bowl(r: number, theta: number, lip = 0.05, squash = 1) {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * theta
    pts.push(v2(Math.sin(t) * r, Math.cos(t) * r * squash))
  }
  const ex = Math.sin(theta) * (r - lip)
  const ey = Math.cos(theta) * (r - lip) * squash
  for (let i = 1; i <= 8; i++) {
    const t = (i / 8) * Math.PI
    pts.push(v2(ex + Math.sin(theta + t) * lip, ey + Math.cos(theta + t) * lip))
  }
  // Bottom to top, so the outside faces out
  return new THREE.LatheGeometry(pts.reverse(), 48)
}

// Points spread evenly over a ball (a Fibonacci spiral), for curls and spikes
function spread(n: number): THREE.Vector3[] {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n
    const r = Math.sqrt(1 - y * y)
    const a = i * Math.PI * (3 - Math.sqrt(5))
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
  })
}
// Where hair grows: above and behind a line across the forehead
const GROWS = new THREE.Vector3(0, 0.82, -0.57)

// Where a point on the face is, by angle from straight ahead
function onFace(yaw: number, pitch: number, r = HEAD_R): [number, number, number] {
  return [Math.sin(yaw) * Math.cos(pitch) * r, Math.sin(pitch) * r * 0.95, Math.cos(yaw) * Math.cos(pitch) * r * 0.95]
}

/* ─── The figure ───────────────────────────────────────────── */

export function buildFigure(character: Character, person: Person, mystery = false): Figure {
  const c = mystery ? { ...character, outfit: 0, hat: 0 } : character
  const material = (colour: string, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color: mystery ? MYSTERY_COLOUR[person] : colour, roughness: 0.52, ...o })

  const main = material(PERSON_COLOUR[person])
  const accent = material(ACCENT[c.accent])
  const skin = material(SKIN[c.skin], { roughness: 0.6 })
  const hair = material(HAIR_COLOUR[c.hairColour], { roughness: 0.68, side: THREE.DoubleSide })
  const ink = material(INK, { roughness: 0.18 })
  const white = material('#ffffff', { roughness: 0.4 })
  const shoe = material(c.accent === 0 ? '#e9ebe6' : '#f5f5f1')

  const add = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    mat: THREE.Material,
    at: [number, number, number] = [0, 0, 0],
    o: { rotate?: [number, number, number]; scale?: [number, number, number] } = {},
  ) => {
    const m = new THREE.Mesh(geometry, mat)
    m.position.set(...at)
    if (o.rotate) m.rotation.set(...o.rotate)
    if (o.scale) m.scale.set(...o.scale)
    parent.add(m)
    return m
  }
  const group = (parent: THREE.Object3D, at: [number, number, number]) => {
    const g = new THREE.Group()
    g.position.set(...at)
    parent.add(g)
    return g
  }

  const root = new THREE.Group()
  const body = group(root, [0, 0.42, 0])
  const head = group(body, [0, HEAD_Y - 0.42, 0])
  const dress = c.outfit === 3
  const longSleeves = [1, 4, 5].includes(c.outfit)

  /* Legs */
  const legs = [-1, 1].map((side) => {
    const leg = group(root, [side * 0.2, 0.46, 0])
    add(leg, pill(0.155, 0.2), dress ? skin : accent, [0, -0.2, 0])
    add(leg, ball(0.2), shoe, [0, -0.37, 0.07], { scale: [0.92, 0.5, 1.3] })
    return leg
  }) as [THREE.Group, THREE.Group]

  /* Torso: a pear, or a flared skirt */
  const torso = dress
    ? [v2(0, 0.86), v2(0.16, 0.85), v2(0.28, 0.76), v2(0.33, 0.6), v2(0.35, 0.46), v2(0.46, 0.22), v2(0.58, -0.04), v2(0.58, -0.09), v2(0.52, -0.1), v2(0, -0.02)]
    : [v2(0, 0.86), v2(0.16, 0.85), v2(0.29, 0.76), v2(0.37, 0.58), v2(0.43, 0.36), v2(0.45, 0.16), v2(0.41, 0), v2(0.28, -0.09), v2(0, -0.11)]
  const profile = new THREE.SplineCurve(torso).getPoints(48).map((p) => v2(p.x, p.y))
  const lathe = (pts: THREE.Vector2[]) => new THREE.LatheGeometry([...pts].reverse(), 48)
  add(body, lathe(profile), main, [0, 0, 0], { scale: [1, 1, 0.88] })
  // A slice of the torso, a touch bigger, for trousers, stripes and bibs
  const slice = (from: number, to: number, grow: number, mat: THREE.Material) => {
    const pts = profile.filter((p) => p.y >= from && p.y <= to).map((p) => v2(p.x + grow, p.y))
    if (pts.length > 1) add(body, lathe([v2(pts[0].x - grow * 1.5, pts[0].y), ...pts, v2(pts[pts.length - 1].x - grow * 1.5, pts[pts.length - 1].y)]), mat, [0, 0, 0], { scale: [1, 1, 0.88] })
  }

  if (!dress) slice(-0.2, 0.1, 0.012, accent)
  if (c.outfit === 1) {
    add(body, new THREE.TorusGeometry(0.25, 0.1, 14, 36), main, [0, 0.78, -0.07], { rotate: [Math.PI / 2 - 0.3, 0, 0], scale: [1.1, 1, 1] })
    add(body, pill(0.09, 0.26), main, [0, 0.24, 0.35], { rotate: [0, 0, Math.PI / 2], scale: [1.15, 1, 0.7] })
    for (const x of [-0.08, 0.08]) add(body, pill(0.016, 0.16), accent, [x, 0.6, 0.31], { rotate: [-0.28, 0, 0] })
  }
  if (c.outfit === 2) {
    slice(-0.2, 0.34, 0.022, accent)
    add(body, pill(0.12, 0.2), accent, [0, 0.43, 0.32], { rotate: [0, 0, Math.PI / 2], scale: [1.35, 1, 0.55] })
    for (const x of [-0.19, 0.19]) {
      add(body, pill(0.035, 0.26), accent, [x, 0.67, 0.275], { rotate: [-0.5, 0, 0] })
      add(body, ball(0.035, 14), white, [x, 0.53, 0.385])
    }
  }
  if (dress) add(body, new THREE.TorusGeometry(0.35, 0.035, 12, 40), accent, [0, 0.46, 0], { rotate: [Math.PI / 2, 0, 0], scale: [1, 0.88, 1] })
  if (c.outfit === 4) for (const y of [0.2, 0.38, 0.56]) slice(y, y + 0.085, 0.01, accent)
  if (c.outfit === 5) {
    for (const s of [-1, 1]) add(body, pill(0.05, 0.11), accent, [s * 0.1, 0.775, 0.22], { rotate: [0.4, 0, s * 0.95], scale: [1, 1, 0.55] })
    for (const [y, z] of [[0.6, 0.325], [0.42, 0.372], [0.24, 0.395]]) add(body, ball(0.026, 12), accent, [0, y, z])
  }

  /* Arms hang from the shoulder */
  const hands = [] as unknown as Figure['hands']
  const arms = [-1, 1].map((side) => {
    const arm = group(body, [side * 0.3, 0.68, 0])
    add(arm, pill(0.105, 0.32), longSleeves ? main : skin, [0, -0.24, 0])
    if (!longSleeves) add(arm, pill(0.125, 0.09), main, [0, -0.09, 0])
    if (c.outfit === 4) for (const y of [-0.16, -0.3]) add(arm, new THREE.CylinderGeometry(0.112, 0.112, 0.06, 24), accent, [0, y, 0])
    hands.push(add(arm, ball(0.125), skin, [0, -0.47, 0]))
    return arm
  }) as [THREE.Group, THREE.Group]

  /* Head and face */
  add(head, ball(HEAD_R, 48), skin, [0, 0, 0], { scale: [1, 0.95, 0.95] })
  const eyes: THREE.Group[] = []
  const lids: THREE.Mesh[] = []
  const brows: THREE.Mesh[] = []
  let smile: THREE.Mesh | undefined
  let mouth: THREE.Group | undefined
  const brow = hair.clone()
  if (c.hairColour >= 3) brow.color.multiplyScalar(0.62) // pale hair needs darker brows to show
  if (!mystery) {
    for (const s of [-1, 1]) {
      add(head, ball(0.11), skin, [s * 0.61, -0.04, 0], { scale: [0.7, 1, 0.8] })
      const eye = group(head, onFace(s * 0.36, 0.0, HEAD_R * 0.985))
      eye.rotation.y = s * 0.36
      add(eye, ball(0.078), ink, [0, 0, 0], { scale: [0.85, 1.08, 0.45] })
      add(eye, ball(0.024, 12), white, [0.022, 0.034, 0.032], { scale: [1, 1, 0.5] })
      eyes.push(eye)
      const lid = add(head, new THREE.TorusGeometry(0.075, 0.017, 10, 22, Math.PI), ink, onFace(s * 0.36, 0, HEAD_R * 1.005), { rotate: [0, s * 0.36, 0], scale: [1, 0.72, 1] })
      lid.visible = false
      lids.push(lid)
      brows.push(add(head, pill(0.02, 0.09), brow, onFace(s * 0.38, 0.27, HEAD_R * 1.0), { rotate: [0, s * 0.38, Math.PI / 2 - s * 0.16] }))
      add(head, ball(0.085), material('#f0605c', { transparent: true, opacity: 0.32, roughness: 0.9 }), onFace(s * 0.62, -0.24, HEAD_R * 0.965), { rotate: [0.2, s * 0.62, 0], scale: [1.15, 0.8, 0.4] })
    }
    const nose = skin.clone()
    nose.color.multiplyScalar(0.9)
    add(head, ball(0.055, 18), nose, onFace(0, -0.13, HEAD_R * 1.0), { scale: [1.1, 0.85, 0.8] })
    smile = add(head, new THREE.TorusGeometry(0.12, 0.02, 10, 28, Math.PI * 0.72), ink, onFace(0, -0.23, HEAD_R * 0.985), { rotate: [0.2, 0, Math.PI * 1.14] })
    mouth = group(head, onFace(0, -0.37, HEAD_R * 0.985))
    mouth.rotation.x = 0.36
    mouth.visible = false
    add(mouth, ball(0.1), material('#6b2226', { roughness: 0.6 }), [0, 0, 0], { scale: [1, 0.85, 0.3] })
    add(mouth, ball(0.06), material('#f27f7c'), [0, -0.035, 0.013], { scale: [1, 0.6, 0.35] })
  }

  /* Hair. Under a hat, the tall styles flatten so nothing pokes through. */
  const covered = c.hat >= 1 && c.hat <= 3
  // Close to the head, with a parting swept across the front so it doesn't sit like a helmet
  const cap = (parting = true) => {
    add(head, bowl(0.648, 1.62, 0.035), hair, [0, 0, 0], { rotate: [-0.72, 0, 0], scale: [1.01, 0.96, 0.97] })
    if (!parting || covered) return
    add(head, ball(0.3), hair, [0.16, 0.45, 0.3], { rotate: [0.55, 0.25, -0.42], scale: [1.35, 0.5, 0.75] })
    add(head, ball(0.2), hair, [-0.3, 0.43, 0.27], { rotate: [0.5, -0.4, 0.75], scale: [1.2, 0.5, 0.8] })
  }
  const puffs = (points: THREE.Vector3[], r: number, at: number) => {
    const geos = points.map((p, i) => ball(r * (1 + ((i * 7) % 5) * 0.035), 14).translate(p.x * at, p.y * at, p.z * at))
    add(head, mergeGeometries(geos), hair)
  }
  const sides = (length: number, tuck: number) => {
    // A curtain round the back, with soft rolls where it meets the face
    const pts = new THREE.SplineCurve([v2(0.5, 0.42), v2(0.68, 0.12), v2(0.71, -0.2), v2(0.7 - tuck * 0.3, -length * 0.7), v2(0.6 - tuck, -length)]).getPoints(24)
    const inner = [...pts].reverse().map((p) => v2(p.x - 0.1, p.y + 0.02))
    add(head, new THREE.LatheGeometry([...pts, ...inner, pts[0]].map((p) => v2(p.x, p.y)), 40, 1.12, Math.PI * 2 - 2.24), hair, [0, 0, 0], { scale: [1, 1, 0.95] })
    for (const s of [-1, 1]) add(head, ball(1, 24), hair, [s * 0.6, -length * 0.45 + 0.1, 0.2], { rotate: [0.12, 0, s * 0.05], scale: [0.13, length * 0.56 + 0.06, 0.21] })
  }

  if (!mystery) {
    switch (c.hair) {
      case 1: cap(); break
      case 2:
        cap(); sides(0.92, 0.08)
        break
      case 3:
        cap(false)
        if (!covered) add(head, ball(0.25), hair, [0, 0.8, -0.14])
        else add(head, ball(0.2), hair, [0, -0.1, -0.74])
        break
      case 4: {
        const grown = spread(120).filter((p) => p.dot(GROWS) > 0.12)
        puffs(covered ? grown.filter((p) => p.y < 0.35) : grown, 0.155, 0.6)
        break
      }
      case 5:
        cap(false); sides(0.5, 0.02)
        add(head, bowl(0.665, 1.0, 0.05), hair, [0, 0, 0.02], { rotate: [0.1, 0, 0] })
        break
      case 6:
        cap(false)
        if (!covered) {
          const geos = spread(70).filter((p) => p.dot(GROWS) > 0.42).map((p) => {
            const g = ball(1, 12).scale(0.11, 0.25, 0.11)
            const lift = new THREE.Vector3(p.x * 0.8, p.y + 0.5, p.z * 0.8).normalize()
            g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), lift))
            return g.translate(p.x * 0.7, p.y * 0.68, p.z * 0.7)
          })
          add(head, mergeGeometries(geos), hair)
        }
        break
      case 7:
        cap()
        add(head, new THREE.TorusGeometry(0.09, 0.045, 12, 24), accent, [0.36, covered ? 0 : 0.42, -0.5], { rotate: [0.2, 0.9, 0] })
        add(head, ball(0.24), hair, [0.66, covered ? -0.3 : 0.12, -0.56], { rotate: [0, 0, 0.42], scale: [0.8, 1.7, 0.8] })
        break
      case 8:
        if (covered) puffs(spread(90).filter((p) => p.dot(GROWS) > 0.05 && p.y < 0.35), 0.2, 0.68)
        else {
          add(head, ball(0.83, 48), hair, [0, 0.27, -0.29], { scale: [1.04, 0.94, 0.86] })
        }
        break
      case 9:
        cap(false)
        if (!covered)
          for (const [x, y, z, s] of [[-0.24, 0.56, 0.3, 0.2], [-0.02, 0.63, 0.32, 0.24], [0.22, 0.62, 0.26, 0.23], [0.02, 0.68, 0.04, 0.27]] as const)
            add(head, ball(s), hair, [x, y, z], { rotate: [-0.3, 0, -0.5], scale: [1.25, 0.85, 1.05] })
        break
    }

    /* Facial hair */
    if (c.beard === 1) {
      // Lots of overlapping puffs, sunk well in, so it reads as one soft shape
      const chin = spread(520).filter((p) => p.y < -0.2 - p.z * 0.12 && p.z > -0.1 && !(p.y > -0.55 && p.z > 0.8))
      puffs(chin, 0.14, 0.545)
    }
    if (c.beard >= 1) for (const s of [-1, 1]) add(head, ball(0.1), hair, onFace(s * 0.13, -0.21, HEAD_R * 1.0), { rotate: [0, s * 0.13, s * -0.3], scale: [1.15, 0.5, 0.5] })

    /* Glasses */
    if (c.glasses > 0) {
      const frame = c.glasses === 3 ? material('#7a3b2a', { roughness: 0.3 }) : ink
      for (const s of [-1, 1]) {
        const lens = group(head, onFace(s * 0.36, 0, HEAD_R * 1.1))
        lens.rotation.y = s * 0.22
        if (c.glasses === 2) add(lens, ball(0.17), ink, [0, 0, 0], { scale: [1.08, 0.85, 0.22] })
        else if (c.glasses === 1) add(lens, new THREE.TorusGeometry(0.155, 0.021, 12, 40), frame)
        else {
          const ring = new THREE.TorusGeometry(0.2, 0.026, 10, 4)
          add(lens, ring.rotateZ(Math.PI / 4), frame, [0, 0, 0], { scale: [1.12, 0.92, 1] })
        }
        add(head, pill(0.018, 0.42), frame, [s * 0.52, 0.03, 0.34], { rotate: [Math.PI / 2, 0, s * 0.42] })
      }
      add(head, pill(0.02, 0.07), frame, onFace(0, 0.03, HEAD_R * 1.13), { rotate: [0, 0, Math.PI / 2] })
    }

    /* On the head */
    if (c.hat === 1) {
      const hat = group(head, [0, 0.04, -0.02])
      hat.rotation.x = -0.3
      add(hat, bowl(0.74, 1.35, 0.04, 1.02), accent)
      add(hat, new THREE.TorusGeometry(0.68, 0.095, 16, 48), accent, [0, 0.16, 0], { rotate: [Math.PI / 2, 0, 0], scale: [1, 1, 1.25] })
      add(hat, ball(0.15), white, [0, 0.8, 0])
    }
    if (c.hat === 2) {
      const hat = group(head, [0, 0.05, -0.01])
      hat.rotation.x = -0.24
      add(hat, bowl(0.725, 1.36, 0.03, 0.96), accent)
      add(hat, ball(0.4, 32), accent, [0, 0.17, 0.72], { rotate: [0.16, 0, 0], scale: [1.15, 0.09, 0.95] })
      add(hat, ball(0.05, 14), accent, [0, 0.7, 0], { scale: [1, 0.6, 1] })
    }
    if (c.hat === 3) {
      const hat = group(head, [0, 0.24, -0.05])
      hat.rotation.x = -0.2
      const rim = new THREE.SplineCurve([v2(0, 0.5), v2(0.3, 0.5), v2(0.48, 0.42), v2(0.58, 0.12), v2(0.66, 0.02), v2(0.9, 0.02), v2(1.06, 0.08), v2(1.06, 0.04), v2(0.9, -0.03), v2(0.6, -0.04)]).getPoints(60)
      const felt = accent.clone()
      felt.side = THREE.DoubleSide
      add(hat, new THREE.LatheGeometry(rim.map((p) => v2(p.x, p.y)), 56), felt)
      add(hat, new THREE.CylinderGeometry(0.575, 0.61, 0.1, 48, 1, true), c.accent === 7 ? white : ink, [0, 0.13, 0])
    }
    if (c.hat === 4) {
      add(head, new THREE.TorusGeometry(0.75, 0.05, 14, 48, Math.PI), accent, [0, 0.02, -0.03], { scale: [0.97, 1.02, 1.3] })
      for (const s of [-1, 1]) {
        add(head, ball(0.21), accent, [s * 0.72, -0.03, -0.02], { scale: [0.55, 1, 1] })
        add(head, ball(0.16), ink, [s * 0.65, -0.03, -0.02], { scale: [0.5, 1, 1] })
      }
    }
    if (c.hat === 5) {
      const flower = group(head, [0.47, 0.47, 0.34])
      flower.rotation.set(-0.5, 0.75, 0)
      flower.scale.setScalar(1.15)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        add(flower, ball(0.095), accent, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.04], { scale: [1, 1, 0.5] })
      }
      add(flower, ball(0.065), material('#ffb400'), [0, 0, 0.08], { scale: [1, 1, 0.6] })
    }
  }

  return { root, body, head, arms, hands, legs, eyes, lids, brows, smile, mouth }
}

export function disposeFigure(f: Figure) {
  f.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    o.geometry.dispose()
    ;(o.material as THREE.Material).dispose()
  })
}
