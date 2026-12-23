// Props and the small things that float up around a character, made from simple shapes like the
// figures are. Each prop is about 0.7 units across, centred where the hands hold it.

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { PropName } from '@/lib/props'

const mat = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness })
const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1))
const ball = (r: number) => new THREE.SphereGeometry(r, 22, 16)
const rod = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 6, 14)

const YELLOW = '#ffce24', BLUE = '#4aa8f5', GREEN = '#4fb457', RED = '#ee5d50', INK = '#1d1a19', PAPER = '#fffdf6', WOOD = '#b77a45'

function heart(size: number, depth = 0.3) {
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(-0.75, 0.02, -0.52, 0.56, -0.22, 0.5)
  s.bezierCurveTo(-0.08, 0.48, 0, 0.36, 0, 0.27)
  s.bezierCurveTo(0, 0.36, 0.08, 0.48, 0.22, 0.5)
  s.bezierCurveTo(0.52, 0.56, 0.75, 0.02, 0, -0.5)
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -depth / 2).scale(size, size, size)
}

export function buildProp(name: PropName): THREE.Group {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    g.add(mesh)
    return mesh
  }
  switch (name) {
    case 'envelope':
      add(box(0.72, 0.48, 0.07), mat(PAPER))
      for (const s of [-1, 1]) add(rod(0.012, 0.36), mat('#cfd6cc'), [s * 0.17, 0.1, 0.037], [0, 0, s * 0.98 + Math.PI])
      add(heart(0.17), mat(RED), [0, 0, 0.055])
      break
    case 'padlock':
      add(new THREE.TorusGeometry(0.15, 0.045, 12, 28, Math.PI), mat('#c3cbc6', 0.25), [0, 0.13, 0])
      for (const s of [-1, 1]) add(rod(0.045, 0.08), mat('#c3cbc6', 0.25), [s * 0.15, 0.1, 0])
      add(box(0.48, 0.38, 0.2, 0.08), mat(GREEN), [0, -0.08, 0])
      add(ball(0.045), mat(INK), [0, -0.05, 0.095])
      add(rod(0.02, 0.07), mat(INK), [0, -0.12, 0.1])
      break
    case 'list':
      add(box(0.54, 0.68, 0.05), mat(PAPER))
      ;[YELLOW, BLUE, GREEN, YELLOW].forEach((c, i) => add(rod(0.035, 0.27 - i * 0.03), mat(c), [-i * 0.015, 0.21 - i * 0.14, 0.03], [0, 0, Math.PI / 2]))
      break
    case 'telescope': {
      const parts: [number, number, number, string][] = [[0.09, 0.26, -0.27, YELLOW], [0.12, 0.26, -0.04, INK], [0.155, 0.3, 0.22, YELLOW]]
      for (const [r, l, x, c] of parts) add(new THREE.CylinderGeometry(r, r * 0.94, l, 28), mat(c), [x, 0, 0], [0, 0, -Math.PI / 2])
      add(new THREE.CylinderGeometry(0.125, 0.125, 0.02, 28), mat('#bfe6ff', 0.1), [0.37, 0, 0], [0, 0, -Math.PI / 2])
      g.rotation.z = 0.35
      break
    }
    case 'house':
      add(box(0.56, 0.4, 0.4, 0.03), mat(PAPER), [0, -0.1, 0])
      add(new THREE.ConeGeometry(0.5, 0.34, 4).rotateY(Math.PI / 4).scale(1.05, 1, 0.82), mat(RED), [0, 0.26, 0])
      add(box(0.13, 0.22, 0.03, 0.02), mat(BLUE), [-0.1, -0.18, 0.2])
      add(box(0.14, 0.13, 0.03, 0.02), mat(YELLOW), [0.13, -0.08, 0.2])
      add(box(0.09, 0.2, 0.09, 0.02), mat(WOOD), [0.19, 0.3, 0])
      break
    case 'teddy': {
      const fur = mat('#c98d54', 0.85), pale = mat('#f1d3a6', 0.85), ink = mat(INK, 0.2)
      add(ball(0.2), fur, [0, -0.15, 0])
      add(ball(0.13), pale, [0, -0.15, 0.09])
      add(ball(0.19), fur, [0, 0.16, 0.02])
      add(ball(0.08), pale, [0, 0.11, 0.17])
      add(ball(0.03), ink, [0, 0.135, 0.245])
      for (const s of [-1, 1]) {
        add(ball(0.075), fur, [s * 0.15, 0.31, 0])
        add(ball(0.024), ink, [s * 0.075, 0.2, 0.185])
        add(ball(0.08), fur, [s * 0.2, -0.05, 0.07])
        add(ball(0.095), fur, [s * 0.14, -0.3, 0.09])
      }
      break
    }
    case 'umbrella': {
      const cloth = [mat(RED), mat(PAPER)]
      for (const m of cloth) m.side = THREE.DoubleSide
      for (let i = 0; i < 8; i++) add(new THREE.SphereGeometry(0.58, 8, 12, (i * Math.PI) / 4, Math.PI / 4, 0, 1.15).scale(1, 0.72, 1), cloth[i % 2], [0, 1.22, 0])
      add(rod(0.026, 1.95), mat(WOOD), [0, 0.65, 0])
      add(ball(0.045), mat(YELLOW), [0, 1.66, 0])
      break
    }
    case 'calendar':
      add(box(0.6, 0.58, 0.07), mat(PAPER))
      add(box(0.6, 0.17, 0.085, 0.03), mat(RED), [0, 0.21, 0])
      for (const s of [-1, 1]) add(rod(0.024, 0.08), mat(INK), [s * 0.15, 0.31, 0.02])
      for (let i = 0; i < 11; i++) add(ball(0.034), mat(i === 6 ? GREEN : '#c9d0c6'), [-0.18 + (i % 4) * 0.12, 0.04 - Math.floor(i / 4) * 0.115, 0.03])
      break
    case 'suitcase':
      add(box(0.68, 0.48, 0.2, 0.08), mat(BLUE))
      for (const s of [-1, 1]) add(box(0.07, 0.49, 0.215, 0.03), mat('#8a4b2a'), [s * 0.18, 0, 0])
      add(new THREE.TorusGeometry(0.1, 0.028, 10, 24, Math.PI), mat('#8a4b2a'), [0, 0.24, 0])
      add(heart(0.11), mat(YELLOW), [0, 0, 0.1])
      break
    case 'paw': {
      const pad = mat('#f7efe0', 0.7), print = mat('#e07f6c', 0.8)
      add(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 40), pad, [0, 0, 0], [Math.PI / 2, 0, 0])
      add(ball(0.13).scale(1.2, 0.95, 0.35), print, [0, -0.09, 0.05])
      for (const [x, y] of [[-0.19, 0.05], [-0.07, 0.15], [0.07, 0.15], [0.19, 0.05]]) add(ball(0.062).scale(0.85, 1.1, 0.45), print, [x, y, 0.05])
      break
    }
    case 'coins':
      // A money box, with a coin on its way in
      add(ball(0.27).scale(1.15, 0.92, 0.95), mat('#f293ad'))
      add(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 24), mat('#e0708f'), [0, -0.01, 0.26], [Math.PI / 2, 0, 0])
      for (const s of [-1, 1]) {
        add(ball(0.018), mat(INK), [s * 0.035, 0, 0.3])
        add(ball(0.026), mat(INK, 0.2), [s * 0.12, 0.09, 0.215])
        add(new THREE.ConeGeometry(0.065, 0.12, 16), mat('#e0708f'), [s * 0.16, 0.24, 0.06], [0, 0, s * -0.4])
        add(rod(0.05, 0.05), mat('#e0708f'), [s * 0.14, -0.24, 0.05])
      }
      add(new THREE.CylinderGeometry(0.12, 0.12, 0.035, 32), mat('#f7c738', 0.28), [0, 0.34, 0], [Math.PI / 2, 0, 0])
      break
    case 'ring':
      add(new THREE.TorusGeometry(0.2, 0.045, 16, 44), mat('#f3bb2c', 0.22), [0, -0.08, 0])
      add(new THREE.OctahedronGeometry(0.15).scale(1, 0.85, 1), new THREE.MeshStandardMaterial({ color: '#c8efff', roughness: 0.08, flatShading: true }), [0, 0.24, 0])
      break
    case 'roller':
      add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 28), mat(GREEN, 0.8), [0, 0.3, 0], [0, 0, Math.PI / 2])
      add(rod(0.018, 0.12), mat('#aeb8b1', 0.3), [0.3, 0.3, 0], [0, 0, Math.PI / 2])
      add(rod(0.018, 0.2), mat('#aeb8b1', 0.3), [0.37, 0.19, 0])
      add(rod(0.018, 0.32), mat('#aeb8b1', 0.3), [0.19, 0.08, 0], [0, 0, Math.PI / 2])
      add(rod(0.05, 0.28), mat(WOOD), [0, -0.12, 0])
      break
  }
  return g
}

export type Bit = 'heart' | 'confetti' | 'z' | 'question' | 'bang' | 'sparkle'

const PARTY = [YELLOW, BLUE, GREEN, RED, '#ff9fc0']
export function buildBit(kind: Bit): THREE.Object3D {
  const g = new THREE.Group()
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, turn = 0) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, 0)
    mesh.rotation.z = turn
    g.add(mesh)
  }
  const party = () => mat(PARTY[Math.floor(Math.random() * PARTY.length)])
  switch (kind) {
    case 'heart': add(heart(0.26), mat(RED, 0.35)); break
    case 'confetti': add(Math.random() < 0.6 ? box(0.11, 0.065, 0.015, 0.005) : ball(0.04), party()); break
    case 'sparkle': add(new THREE.OctahedronGeometry(0.09).scale(0.55, 1.2, 0.55), mat(YELLOW, 0.3)); break
    case 'z': {
      const m = mat('#7d93a3')
      add(rod(0.02, 0.13), m, 0, 0.08, Math.PI / 2)
      add(rod(0.02, 0.17), m, 0, 0, -0.76)
      add(rod(0.02, 0.13), m, 0, -0.08, Math.PI / 2)
      break
    }
    case 'question': {
      const m = mat(GREEN)
      add(new THREE.TorusGeometry(0.09, 0.03, 10, 24, Math.PI * 1.35).rotateZ(-Math.PI * 0.4), m, 0, 0.1)
      add(rod(0.03, 0.05), m, 0, -0.03)
      add(ball(0.037), m, 0, -0.15)
      break
    }
    case 'bang': add(rod(0.038, 0.15), mat(RED), 0, 0.06); add(ball(0.042), mat(RED), 0, -0.13); break
  }
  return g
}

export function disposeTree(o: THREE.Object3D) {
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return
    m.geometry.dispose()
    ;(m.material as THREE.Material).dispose()
  })
}
