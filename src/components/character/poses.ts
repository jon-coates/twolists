// How a character holds themselves. A mood is what they're doing until told otherwise; an act is a
// one-off reaction played over the top. Both only fill in a pose, which engine.ts eases towards.

export type Mood =
  | 'idle' | 'think' | 'write' | 'listen' | 'read' | 'hide' | 'carry' | 'talk' | 'hear'
  | 'wait' | 'sleep' | 'unsure' | 'cheer' | 'dance'

export type Act =
  | 'wave' | 'hop' | 'nod' | 'shake' | 'clap' | 'spin' | 'catch' | 'toss' | 'gasp' | 'highfive' | 'aw'
  | 'hat' | 'chin' | 'glasses' | 'hair' | 'admire' | 'kiss' | 'peek' | 'giggle' | 'look'

export const ACT_SECONDS: Record<Act, number> = {
  wave: 1.9, hop: 0.5, nod: 0.8, shake: 0.8, clap: 1.5, spin: 0.85, catch: 0.8, toss: 0.6, gasp: 1, highfive: 0.9, aw: 1.3,
  hat: 1.1, chin: 1.6, glasses: 1.1, hair: 0.9, admire: 1.5, kiss: 1.3, peek: 1.5, giggle: 1.1, look: 2.2,
}

type Point = [number, number, number]
export type Pose = {
  // Where each hand is, measured from the hips: out to its own side, up, and forward
  hands: [Point, Point]
  lean: number // forward
  tilt: number // to the side
  head: Point // nod, turn, tilt
  lift: number
  squash: number
  yaw: number
  tap: number // a foot lifting, 0 to 1
  eyes: number // 0 shut, 1 open, more is wide
  mouth: number // 0 a smile, 1 wide open
  brow: number
  follow: number // how much the head follows the pointer
}

const { sin, abs, PI, min, max } = Math
const arc = (p: number) => sin(p * PI) // up and back down
const hold = (p: number, edge = 0.18) => min(1, p / edge, (1 - p) / edge) // in, stay, out

const rest = (): Pose => ({
  hands: [[0.45, 0.23, 0.03], [0.45, 0.23, 0.03]],
  lean: 0, tilt: 0, head: [0, 0, 0], lift: 0, squash: 0, yaw: 0, tap: 0, eyes: 1, mouth: 0, brow: 0, follow: 1,
})

// `t` is seconds, `inner` the arm nearest the other person, `holding` whether they have a prop
export function moodPose(mood: Mood, t: number, inner: 0 | 1, holding: boolean): Pose {
  const p = rest()
  const outer = (1 - inner) as 0 | 1
  const toward = inner === 1 ? 1 : -1
  const both = (at: Point) => { p.hands = [[...at], [...at]] }
  p.head = [0, sin(t * 0.7) * 0.05, sin(t * 0.9) * 0.025]
  if (holding) both([0.29, 0.48 + sin(t * 2) * 0.012, 0.52])

  switch (mood) {
    case 'think':
      p.hands[outer] = [0.1, 0.8 + sin(t * 3) * 0.015, 0.63]
      if (!holding) p.hands[inner] = [0.08, 0.4, 0.5]
      p.head = [-0.1 + sin(t * 0.8) * 0.04, toward * (0.12 + sin(t * 0.6) * 0.16), toward * -0.13]
      p.brow = 0.6
      p.follow = 0.4
      break
    case 'write':
      p.hands[0] = [0.17, 0.46 + max(0, sin(t * 13)) * 0.08, 0.53]
      p.hands[1] = [0.17, 0.46 + max(0, -sin(t * 13)) * 0.08, 0.53]
      p.head = [0.24, sin(t * 1.7) * 0.14, 0]
      p.lean = 0.06
      p.follow = 0
      break
    case 'listen':
      p.hands[outer] = [0.74, 1.22, 0.16]
      p.head = [0.04 + max(0, sin(t * 2.6)) * 0.07, 0, toward * -0.02 + (outer === 0 ? 0.17 : -0.17)]
      p.tilt = outer === 0 ? 0.07 : -0.07
      p.brow = 1
      p.follow = 0.2
      break
    case 'read':
      p.head = [0.26, sin(t * 2.2) * 0.2, 0]
      if (!holding) both([0.27, 0.5, 0.52])
      p.follow = 0
      break
    case 'hide':
      both([0.21, 1.27 + sin(t * 2.4) * 0.01, 0.7])
      p.head = [0.05, 0, 0]
      p.tilt = sin(t * 1.6) * 0.045
      p.follow = 0
      break
    case 'carry':
      both([0.68, 1.4 + sin(t * 9) * 0.03, 0.08])
      p.head = [-0.16, sin(t * 2) * 0.1, 0]
      p.tilt = sin(t * 4.5) * 0.05
      p.eyes = 1.12
      p.mouth = 0.35
      break
    case 'talk':
      if (!holding) p.hands[outer] = [0.24, 0.36, 0.44]
      p.hands[inner] = [0.42 + sin(t * 2.3) * 0.08, 0.62 + sin(t * 4.1) * 0.13, 0.42]
      p.mouth = 0.2 + abs(sin(t * 8.5) * sin(t * 2.1)) * 0.55
      p.head = [sin(t * 4.1) * 0.05, toward * 0.12, sin(t * 2.3) * 0.06]
      p.lean = 0.04
      p.follow = 0.1
      break
    case 'hear':
      if (!holding) both([0.1, 0.36, 0.48])
      p.head = [max(0, sin(t * 3.4)) * (sin(t * 0.85) > 0 ? 0.16 : 0.02), toward * 0.14, toward * -0.09]
      p.follow = 0.1
      break
    case 'wait':
      if (!holding) both([0.1, 0.36, 0.48])
      p.tap = max(0, sin(t * 7)) * (sin(t * 0.8) > -0.2 ? 1 : 0)
      p.head = [0, sin(t * 0.8) * 0.45, 0]
      break
    case 'sleep':
      p.head = [0.34 + sin(t * 1.3) * 0.05, 0, 0.16]
      p.tilt = -0.05
      p.squash = 0.012 + sin(t * 1.3) * 0.014
      p.eyes = 0
      p.follow = 0
      break
    case 'unsure':
      both([0.6, 0.56 + sin(t * 1.8) * 0.03, 0.26])
      p.head = [0, sin(t * 1.1) * 0.12, 0.13 * toward]
      p.brow = 0.9
      p.follow = 0.5
      break
    case 'cheer':
      p.hands[0] = [0.62 + sin(t * 9) * 0.05, 1.2, 0.05]
      p.hands[1] = [0.62 + sin(t * 9 + 1) * 0.05, 1.2, 0.05]
      p.lift = abs(sin(t * 5)) * 0.06
      p.mouth = 0.6
      break
    case 'dance': {
      const beat = sin(t * 5.6)
      p.hands[0] = [0.6, 0.75 + beat * 0.42, 0.28]
      p.hands[1] = [0.6, 0.75 - beat * 0.42, 0.28]
      p.tilt = beat * 0.1
      p.head = [0, 0, -beat * 0.12]
      p.yaw = sin(t * 2.8) * 0.35
      p.lift = abs(sin(t * 5.6)) * 0.07
      p.mouth = 0.45
      p.follow = 0.2
      break
    }
  }
  return p
}

// `p` runs from 0 to 1 over the act
export function applyAct(act: Act, p: number, pose: Pose, inner: 0 | 1) {
  const outer = (1 - inner) as 0 | 1
  const toward = inner === 1 ? 1 : -1
  const h = hold(p)
  const both = (at: Point) => { pose.hands = [[...at], [...at]] }
  switch (act) {
    case 'wave':
      if (p < 0.9) pose.hands[outer] = [0.6 + sin(p * 21) * 0.15, 1.16, 0.12]
      pose.tilt += (outer === 0 ? -1 : 1) * 0.05 * h
      pose.mouth = max(pose.mouth, 0.5 * h)
      break
    case 'hop':
      pose.lift += arc(p) * 0.28
      pose.squash -= arc(p) * 0.05
      break
    case 'nod':
      pose.head = [abs(sin(p * PI * 2)) * 0.3, pose.head[1] * 0.3, 0]
      break
    case 'shake':
      pose.head = [0.04, sin(p * PI * 4) * 0.36, 0]
      break
    case 'clap': {
      const open = abs(sin(p * PI * 6)) * 0.22
      both([0.07 + open, 0.66, 0.55])
      pose.lift += abs(sin(p * PI * 3)) * 0.07
      pose.eyes = 0.12
      pose.mouth = 0.6 * h
      break
    }
    case 'spin':
      pose.yaw += (1 - (1 - p) ** 3) * PI * 2
      pose.lift += arc(p) * 0.16
      both([0.62, 0.52, 0.05])
      break
    case 'catch':
      if (p < 0.55) both([0.3, 0.92, 0.5])
      pose.lift += arc(min(1, p * 1.6)) * 0.14
      pose.eyes = 1.25
      pose.mouth = 0.5 * h
      break
    case 'toss':
      pose.hands[inner] = p < 0.35 ? [0.42, 0.3, -0.2] : [0.62, 1.05, 0.35]
      pose.tilt += toward * (p < 0.35 ? 0.1 : -0.12)
      break
    case 'gasp':
      both([0.2, 0.86, 0.62])
      pose.eyes = 1.3
      pose.mouth = 0.75
      pose.brow = 1.4
      pose.lift += arc(min(1, p * 2.4)) * 0.16
      pose.head = [-0.08, 0, 0]
      break
    case 'highfive':
      pose.hands[inner] = p < 0.3 ? [0.4, 1.05, 0.05] : [0.68, 1.22, 0.14]
      pose.lift += arc(p) * 0.2
      pose.mouth = 0.6 * h
      break
    case 'aw':
      pose.head = [0.26 * h, pose.head[1], 0.12 * h]
      pose.squash += 0.035 * h
      pose.lean += 0.06 * h
      pose.brow = 1.1 * h
      pose.follow = 0
      break
    case 'hat':
      both([0.55, 1.62 + arc(p) * 0.06, 0.16])
      pose.head = [-0.06, sin(p * PI * 2) * 0.12, 0]
      break
    case 'chin':
      pose.hands[outer] = [0.06, 0.78 + sin(p * 22) * 0.04, 0.68]
      pose.head = [-0.05, 0.14 * toward, 0.06]
      pose.eyes = 0.55
      pose.brow = 0.8
      break
    case 'glasses':
      pose.hands[outer] = [0.44, 1.26 + (p > 0.35 && p < 0.6 ? 0.06 : 0), 0.58]
      pose.head = [0.1 - h * 0.16, 0, 0]
      pose.brow = h
      break
    case 'hair':
      pose.head = [-0.08 * h, sin(p * PI * 3) * 0.5, sin(p * PI * 3) * 0.16]
      pose.eyes = 0.12
      break
    case 'admire':
      both([0.58, 0.3, 0.22])
      pose.head = [0.3 * h, sin(p * PI * 2) * 0.3, 0]
      pose.yaw += sin(p * PI * 2) * 0.45
      pose.follow = 0
      break
    case 'kiss':
      pose.hands[inner] = p < 0.45 ? [0.05, 1.02, 0.66] : [0.45, 0.95, 0.62]
      pose.eyes = p < 0.45 ? 0.1 : 1
      pose.lean += 0.05 * h
      break
    case 'peek':
      pose.hands[inner] = [0.3, 1.27 - h * 0.24, 0.66]
      pose.head = [0, toward * 0.26 * h, 0]
      pose.eyes = 1.15
      break
    case 'giggle':
      pose.hands[inner] = [0.08, 0.98, 0.66]
      pose.lift += abs(sin(p * PI * 6)) * 0.035
      pose.eyes = 0.1
      pose.tilt += sin(p * PI * 6) * 0.03
      break
    case 'look':
      pose.head = [-0.04, sin(p * PI * 2) * 0.55, 0]
      pose.follow = 0
      break
  }
}
