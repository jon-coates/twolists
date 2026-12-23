// Puts characters on a canvas and brings them to life. Only ever loaded in the browser, and only
// when a page shows a character (see Cast.tsx and Portrait.tsx), so three.js never holds up a page.

import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { encodeCharacter, type Character } from '@/lib/character'
import type { Person } from '@/lib/plan'
import type { PropName } from '@/lib/props'
import { HIP, buildFigure, disposeFigure, placeFoot, placeHand, setEye, type Figure } from './figure'
import { ACT_SECONDS, applyAct, moodPose, type Act, type Mood, type Pose } from './poses'
import { buildBit, buildProp, disposeTree, type Bit } from './props'

export type { Act, Mood } from './poses'
export type ActorState = {
  character: Character
  person: Person
  mystery?: boolean // plain and faceless, for someone who hasn't arrived yet
  x?: number // where they stand, in pixels from the middle of the canvas
  from?: number // where they walk in from, the first time they're seen
  face?: number // which way they're turned, in radians: 0 is towards us
  mood?: Mood
  prop?: PropName
}

const key = (a: ActorState) => (a.mystery ? `?${a.person}` : `${a.person}${encodeCharacter(a.character)}`)

// Every scene on a page is drawn by one renderer and copied to its own canvas, because browsers
// only allow a handful of WebGL canvases at a time
let studio: { renderer: THREE.WebGLRenderer; room: THREE.Texture } | null = null
function getStudio() {
  if (studio) return studio
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setScissorTest(true)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  pmrem.dispose()
  return (studio = { renderer, room })
}

function render(scene: THREE.Scene, camera: THREE.Camera, to: CanvasRenderingContext2D) {
  const { renderer } = getStudio()
  const { width: w, height: h } = to.canvas
  const from = renderer.domElement
  if (from.width < w || from.height < h) renderer.setSize(Math.max(from.width, w), Math.max(from.height, h), false)
  renderer.setViewport(0, 0, w, h)
  renderer.setScissor(0, 0, w, h)
  renderer.render(scene, camera)
  to.clearRect(0, 0, w, h)
  to.drawImage(from, 0, from.height - h, w, h, 0, 0, w, h)
}

function makeScene() {
  const scene = new THREE.Scene()
  scene.environment = getStudio().room
  scene.environmentIntensity = 0.55
  scene.add(new THREE.HemisphereLight('#ffffff', '#dfe9dc', 1.1))
  const light = new THREE.DirectionalLight('#fff6e6', 2.1)
  light.position.set(-3, 5, 6)
  scene.add(light)
  const rim = new THREE.DirectionalLight('#dbeeff', 0.9)
  rim.position.set(4, 3, -4)
  scene.add(rim)
  return scene
}

// The soft patch of shade under someone's feet
let shade: THREE.Texture | null = null
function shadow() {
  if (!shade) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(19,39,29,0.42)')
    grad.addColorStop(0.55, 'rgba(19,39,29,0.2)')
    grad.addColorStop(1, 'rgba(19,39,29,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    shade = new THREE.CanvasTexture(c)
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.01
  return m
}

const damp = (from: number, to: number, speed: number, dt: number) => from + (to - from) * (1 - Math.exp(-speed * dt))

const wobble = new THREE.Quaternion()
const flop = new THREE.Euler()
const aim = new THREE.Vector3()
const reach = new THREE.Vector3()

/* ─── One person ───────────────────────────────────────────── */

// A spring, for anything that should overshoot and wobble
class Spring {
  v = 0
  constructor(public x: number, private stiff: number, private drag: number) {}
  step(to: number, dt: number) {
    this.v += ((to - this.x) * this.stiff - this.v * this.drag) * dt
    return (this.x += this.v * dt)
  }
}
// Small things people do when nothing's happening
const FIDGETS: Act[] = ['look', 'look', 'stretch', 'hair', 'giggle', 'hop']

class Actor {
  holder = new THREE.Group()
  figure!: Figure
  private key = ''
  x: number | null = null
  private yaw = 0
  private act: { name: Act; at: number } | null = null
  private next: Act[] = []
  private hands = [new THREE.Vector3(0.72, 0.2, 0.12), new THREE.Vector3(0.72, 0.2, 0.12)]
  private now = { lean: 0, eyes: 1, pleased: 0, mouth: 0, brow: 0, cover: 0, turn: 0, nod: 0, lookX: 0, lookY: 0 }
  private squash = new Spring(0, 260, 15)
  private tilt = new Spring(0, 90, 11)
  private flop = new Spring(0, 130, 7)
  private nodding = new Spring(0, 130, 7)
  private lift = 0
  private speed = 0
  private lastYaw = 0
  private nextBlink = 1 + Math.random() * 3
  private nextFidget = 4 + Math.random() * 6
  private nextZ = 0.5
  private phase = Math.random() * 6
  private stride = 0
  private shadow = shadow()
  private prop: { name: PropName; model: THREE.Group; size: number } | null = null
  state!: ActorState

  constructor(state: ActorState, private emit: (kind: Bit, actor: Actor) => void) {
    this.holder.add(this.shadow)
    this.set(state)
  }

  get inner(): 0 | 1 {
    return this.state.face !== undefined && this.state.face < 0 ? 0 : 1
  }

  set(state: ActorState) {
    const k = key(state)
    if (k !== this.key) {
      if (this.figure) {
        this.holder.remove(this.figure.root)
        disposeFigure(this.figure)
      }
      this.figure = buildFigure(state.character, state.person, state.mystery)
      this.holder.add(this.figure.root)
      this.key = k
      if (this.prop) this.hold(this.prop.name) // it may need to be further out on a new shape
    }
    if (state.mood !== this.state?.mood) this.nextFidget = 5 + Math.random() * 6
    this.state = state
    if (state.prop !== this.prop?.name) this.hold(state.prop)
  }

  private hold(name?: PropName) {
    if (this.prop) {
      this.prop.model.removeFromParent()
      disposeTree(this.prop.model)
      this.prop = null
    }
    if (!name) return
    const model = buildProp(name)
    const { shape, coat } = this.figure
    const side = this.inner === 1 ? -1 : 1
    if (name === 'umbrella') model.position.set(side * (shape.wide + coat + 0.24), 0.36, 0.34)
    else model.position.set(0, 0.36, shape.out(0.36, 0) + coat * 0.5 + 0.22)
    this.figure.body.add(model)
    this.prop = { name, model, size: 0 }
  }

  private place = 0
  stand(x: number) {
    this.place = x
  }
  get halfWidth() {
    return this.figure.shape.wide + this.figure.coat * 0.6 + 0.1
  }

  play(...acts: Act[]) {
    const [first, ...rest] = acts
    this.act = { name: first, at: 0 }
    this.next = rest
  }

  // `perUnit` turns pixels into the scene's units; `look` is where the pointer is, -1 to 1
  update(clock: number, dt: number, perUnit: number, look: { x: number; y: number }, still: boolean, spin: number) {
    const { root, body, face, eyes, smile, mouth, shape, wobbly, moving } = this.figure
    const s = this.state
    const mood = s.mood ?? 'idle'
    const t = still ? 0.6 : clock + this.phase
    const ease = (from: number, to: number, speed: number) => (still ? to : damp(from, to, speed, dt))

    // Walk to where they should be, turning the way they're going
    const target = this.place / perUnit
    if (still) this.x = target
    else if (this.x === null) this.x = (s.from ?? this.place) / perUnit
    const before = this.x!
    const gap = damp(before, target, 3.2, dt) - before
    this.x = before + THREE.MathUtils.clamp(gap, -3.4 * dt, 3.4 * dt)
    const speed = dt > 0 ? (this.x - before) / dt : 0
    const walking = Math.min(1, Math.abs(speed) / 0.5)
    this.stride += Math.abs(speed) * dt * 7
    this.holder.position.x = this.x

    if (!still && mood === 'idle' && !this.act && walking < 0.1 && (this.nextFidget -= dt) < 0) {
      this.nextFidget = 6 + Math.random() * 8
      this.play(FIDGETS[Math.floor(Math.random() * (s.prop ? 2 : FIDGETS.length))])
    }
    if (!still && mood === 'sleep' && (this.nextZ -= dt) < 0) {
      this.nextZ = 1.25
      this.emit('z', this)
    }

    const pose: Pose = moodPose(mood, t, this.inner, Boolean(s.prop))
    if (this.act) {
      this.act.at += dt
      const p = this.act.at / ACT_SECONDS[this.act.name]
      if (p < 1) applyAct(this.act.name, p, pose, this.inner)
      else {
        const next = this.next.shift()
        this.act = next ? { name: next, at: 0 } : null
      }
    }

    if (s.prop === 'umbrella' && mood === 'idle' && !this.act) {
      // Too tall for the middle, so it's held out to one side
      pose.hands[1 - this.inner] = [shape.wide + this.figure.coat + 0.22, 0.4, 0.36]
      pose.hands[this.inner] = [0.72, 0.2, 0.12]
    }

    const facing = (s.face ?? 0) + (Math.abs(speed) > 0.08 ? Math.sign(speed) * 0.75 * walking : 0)
    this.yaw = ease(this.yaw, facing, 7)
    const yaw = this.yaw + pose.yaw + spin
    root.rotation.y = yaw

    const n = this.now
    const f = still ? 0 : pose.follow
    const lookX = THREE.MathUtils.clamp(look.x * 1.5, -1, 1)
    const lookY = THREE.MathUtils.clamp(look.y * 1.5, -1, 1)
    n.lean = ease(n.lean, pose.lean + pose.head[0] * 0.32, 8)
    n.eyes = ease(n.eyes, pose.eyes, 20)
    n.mouth = ease(n.mouth, pose.mouth, 18)
    n.brow = ease(n.brow, pose.brow, 12)
    n.turn = ease(n.turn, pose.head[1] + lookX * 0.28 * f, 9)
    n.nod = ease(n.nod, pose.head[0] + lookY * 0.16 * f, 11)
    // The eyes get there before the head does
    n.lookX = ease(n.lookX, lookX * f - this.yaw * 0.5 * (1 - f) + pose.head[1] * 0.9, 16)
    n.lookY = ease(n.lookY, lookY * f + pose.head[0] * 1.6, 16)

    // Up in the air, and a squash on landing
    const lift = Math.max(0, pose.lift) + Math.abs(Math.sin(this.stride)) * 0.09 * walking
    if (dt > 0) {
      const rising = (lift - this.lift) / dt
      if (this.lift > 0.03 && lift <= 0.03) this.squash.v += 1.7
      const push = (speed - this.speed) / Math.max(dt, 0.008)
      this.squash.step(pose.squash - THREE.MathUtils.clamp(rising * 0.02, -0.05, 0.05), dt)
      this.tilt.step(pose.tilt + pose.head[2] * 0.75 - THREE.MathUtils.clamp(speed * 0.07 + push * 0.004, -0.22, 0.22), dt)
      const turning = (yaw - this.lastYaw) / dt
      this.flop.step(THREE.MathUtils.clamp(speed * 0.22 + this.tilt.v * 0.18, -0.6, 0.6), dt)
      this.nodding.step(THREE.MathUtils.clamp(-rising * 0.16, -0.5, 0.5), dt)
      moving.sway.value.set(
        damp(moving.sway.value.x, THREE.MathUtils.clamp(-speed * 0.4 - turning * 0.06, -0.9, 0.9), 9, dt),
        damp(moving.sway.value.y, THREE.MathUtils.clamp(-rising * 0.35, -0.9, 0.9), 9, dt),
        0,
      )
    } else if (still) {
      this.squash.x = pose.squash
      this.tilt.x = pose.tilt + pose.head[2] * 0.75
    }
    this.lift = lift
    this.speed = speed
    this.lastYaw = yaw

    const breath = still ? 0 : Math.sin(t * 2) * 0.011
    const tall = 1 - this.squash.x * 1.5 + breath
    body.position.y = HIP + lift
    body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall))
    body.rotation.set(n.lean, n.turn * 0.28, this.tilt.x)
    this.shadow.scale.setScalar((0.75 + shape.wide * 0.55) * (1 - Math.min(0.4, lift * 0.8)))
    for (const w of wobbly) {
      wobble.setFromEuler(flop.set(this.nodding.x * w.loose * 0.6, 0, this.flop.x * w.loose))
      w.o.quaternion.copy(wobble).multiply(w.rest)
    }

    // Feet stay on the floor while the body bounces, until it's too high for them to reach
    const step = Math.sin(this.stride)
    const off = Math.max(0, lift - 0.09)
    const kick = pose.paddle * Math.sin(t * 24) * 0.12 * Math.min(1, off * 8)
    placeFoot(this.figure, 0, off + Math.max(0, Math.cos(this.stride)) * 0.1 * walking, step * 0.26 * walking + kick)
    placeFoot(this.figure, 1, off + Math.max(0, -Math.cos(this.stride)) * 0.1 * walking + pose.tap * 0.09, -step * 0.26 * walking - kick)

    // Hands get bigger to cover their eyes, and meet in the middle over a single one
    n.cover = ease(n.cover, pose.cover, 12)
    const oneEye = eyes.length === 1
    ;([0, 1] as const).forEach((i) => {
      const side = i === 0 ? -1 : 1
      const [x, y, z] = pose.hands[i]
      aim.set(pose.cover ? (oneEye ? x * 0.55 : x) : x, pose.cover ? y + shape.face - 1 + (eyes.length === 3 ? 0.03 : 0) : y, z + pose.cover * 0.12 + (s.prop || this.act ? 0 : step * walking * side * 0.3))
      if (still) this.hands[i].copy(aim)
      else this.hands[i].lerp(aim, 1 - Math.exp(-13 * dt))
      placeHand(this.figure, i, reach.copy(this.hands[i]).setX(side * this.hands[i].x), n.cover * 0.15)
      this.figure.hands[i].scale.setScalar(1 + n.cover * 0.75)
    })

    if (this.prop) {
      const p = this.prop
      p.size = still ? 1 : Math.min(1, p.size + dt * 2.6)
      const pop = p.size < 1 ? 1 + 2.7 * (p.size - 1) ** 3 + 1.7 * (p.size - 1) ** 2 : 1
      p.model.scale.setScalar(Math.max(0.001, pop))
      p.model.position.y = 0.36 + Math.sin(t * 2) * (still ? 0 : 0.012)
    }

    // The face slides over the body, which is how they turn and nod
    const drop = THREE.MathUtils.clamp(-n.nod * 0.34, -0.16, 0.12)
    face.turn.rotation.y = n.turn * 0.72
    face.slide.position.set(0, drop, shape.out(shape.face + drop, n.turn * 0.72) - shape.out(shape.face, 0))
    moving.face.value.copy(shape.at(shape.face - 0.12 + drop, n.turn * 0.72))

    this.nextBlink -= dt
    if (this.nextBlink < -0.13) this.nextBlink = 2 + Math.random() * 3.5
    const awake = face.sleepy ? 0.55 : 1
    const open = !still && this.nextBlink < 0 ? 0 : n.eyes * awake
    // Closed happily curves up; asleep or blinking curves down
    n.pleased = ease(n.pleased, pose.eyes < 0.35 && mood !== 'sleep' ? 1 : 0, 20)
    for (const e of eyes) {
      setEye(e, open, n.pleased, n.lookX, n.lookY)
      if (e.brow) {
        const up = n.brow * 0.05 + (n.eyes > 1 ? 0.03 : 0)
        e.brow.position.y = e.root.position.y + e.r + 0.09 + up
        e.brow.visible = n.brow > 0.25
      }
    }
    if (smile && mouth) {
      mouth.visible = n.mouth > 0.14
      smile.visible = !mouth.visible
      mouth.scale.set(0.85 + n.mouth * 0.65, 0.4 + n.mouth * 1.25, 1.2)
    }
  }

  dispose() {
    this.hold()
    disposeFigure(this.figure)
    this.shadow.geometry.dispose()
    ;(this.shadow.material as THREE.Material).dispose()
  }
}

/* ─── Things in the air ────────────────────────────────────── */

type Floating = { o: THREE.Object3D; v: THREE.Vector3; age: number; life: number; fall: number; turn: THREE.Vector3; size: number }
type Flight = { o: THREE.Object3D; from: Actor; to: Actor; at: number; done: () => void }

// Lowered if a device can't keep up
let sharpest = 2

/* ─── A stage of people ────────────────────────────────────── */

export class Stage {
  private to: CanvasRenderingContext2D
  private scene = makeScene()
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60)
  private actors: Actor[] = []
  private air: Floating[] = []
  private flights: Flight[] = []
  private frame = 0
  private last = 0
  private drawnAt = 2
  private slow = { frames: -40, time: 0 } // the first few are always slow
  private running = false
  private perUnit = 100
  private look = { x: 0, y: 0 }
  private spin = 0
  private spinSpeed = 0
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private cleanup: (() => void)[] = []

  // `tall` is how many units fit the canvas's height; `ground` how far up from the bottom, in
  // pixels, their feet are; `turn` lets people drag to spin the characters
  constructor(private canvas: HTMLCanvasElement, private o: { tall: number; ground: number; turn?: boolean }) {
    this.to = canvas.getContext('2d')!
    this.resize()

    const watch = new ResizeObserver(() => this.resize())
    watch.observe(canvas)
    // Only draws while it's on screen
    const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? this.start() : this.pause()))
    seen.observe(canvas)
    this.cleanup.push(() => watch.disconnect(), () => seen.disconnect())

    if (!this.still) {
      // Follows a mouse, or a finger while it's down
      const move = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect()
        this.look.x = (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)
        this.look.y = (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)
      }
      const lifted = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') this.look = { x: 0, y: 0 }
      }
      addEventListener('pointermove', move, { passive: true })
      addEventListener('pointerup', lifted)
      addEventListener('pointercancel', lifted)
      canvas.addEventListener('click', this.poke)
      this.cleanup.push(() => {
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', lifted)
        removeEventListener('pointercancel', lifted)
        canvas.removeEventListener('click', this.poke)
      })
    }
    if (o.turn) this.allowTurning()
  }

  // Tap someone and they react
  private poke = (e: MouseEvent) => {
    if (Math.abs(this.spin) > 0.15) return // that was a drag to turn them
    const r = this.canvas.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) / this.perUnit
    const near = this.actors.find((a) => Math.abs((a.x ?? 0) - x) < 0.85)
    if (!near) return
    const act = (['giggle', 'wave', 'spin', 'kiss', 'hop', 'hair', 'stretch'] as const)[Math.floor(Math.random() * 7)]
    near.play(act)
    if (act === 'kiss') setTimeout(() => this.puff('heart', near), 600)
  }

  private allowTurning() {
    const { canvas } = this
    let from: number | null = null
    const down = (e: PointerEvent) => {
      from = e.clientX
      canvas.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (from === null) return
      this.spinSpeed = (e.clientX - from) * 0.012
      this.spin += this.spinSpeed
      from = e.clientX
      if (this.still) this.draw(0)
    }
    const up = () => (from = null)
    canvas.style.touchAction = 'pan-y'
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    this.cleanup.push(() => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
    })
  }

  private resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    const sharp = Math.min(devicePixelRatio, sharpest)
    this.drawnAt = sharpest
    this.canvas.width = Math.round(w * sharp)
    this.canvas.height = Math.round(h * sharp)
    this.perUnit = h / this.o.tall
    const halfW = w / this.perUnit / 2
    const c = this.camera
    c.left = -halfW
    c.right = halfW
    c.bottom = -this.o.ground / this.perUnit
    c.top = c.bottom + this.o.tall
    // Looking down slightly, so there's a top to things
    const tilt = 0.12
    c.position.set(0, Math.sin(tilt) * 20, Math.cos(tilt) * 20)
    c.lookAt(0, 0, 0)
    c.updateProjectionMatrix()
    if (this.last || this.still) this.draw(0)
  }

  set(states: ActorState[]) {
    states.forEach((s, i) => {
      if (this.actors[i]) this.actors[i].set(s)
      else {
        this.actors[i] = new Actor(s, this.puff)
        this.scene.add(this.actors[i].holder)
      }
    })
    for (const gone of this.actors.splice(states.length)) {
      this.scene.remove(gone.holder)
      gone.dispose()
    }
    this.draw(0)
  }

  play(i: number, ...acts: Act[]) {
    if (!this.still) this.actors[i]?.play(...acts)
  }

  // One small thing floats up from someone
  puff = (kind: Bit, a: Actor) => {
    if (this.still || this.air.length > 90) return
    const o = buildBit(kind)
    const side = a.inner === 0 ? 1 : -1
    o.position.set((a.x ?? 0) + (kind === 'heart' ? 0 : side * 0.6), kind === 'heart' ? 1.6 : 1.95, 1.2)
    this.float(o, new THREE.Vector3((kind === 'heart' ? -side * 0.25 : side * 0.12) + (Math.random() - 0.5) * 0.15, 0.42, 0), kind === 'z' ? 1.9 : 1.4, 0, new THREE.Vector3())
  }

  rise(kind: Bit, i: number) {
    if (this.actors[i]) this.puff(kind, this.actors[i])
  }

  // A shower of confetti or a flurry of hearts, from between everyone
  burst(kind: 'confetti' | 'heart' | 'sparkle', count = kind === 'confetti' ? 46 : 7) {
    if (this.still) return
    const mid = this.actors.reduce((n, a) => n + (a.x ?? 0), 0) / (this.actors.length || 1)
    for (let i = 0; i < count; i++) {
      const o = buildBit(kind)
      o.position.set(mid + (Math.random() - 0.5) * (kind === 'confetti' ? 0.5 : 1.5), 1.2 + Math.random() * 0.6, 0.9)
      const wide = kind === 'confetti' ? 4.4 : 1.7
      const v = new THREE.Vector3((Math.random() - 0.5) * wide, (kind === 'confetti' ? 1.6 : 0.5) + Math.random() * 1.5, Math.random() * 0.5)
      this.float(o, v, kind === 'confetti' ? 2.4 : 1.6, kind === 'confetti' ? 2.7 : 0.3, kind === 'confetti' ? new THREE.Vector3(Math.random() * 9, Math.random() * 7, Math.random() * 6) : new THREE.Vector3())
    }
  }

  private float(o: THREE.Object3D, v: THREE.Vector3, life: number, fall: number, turn: THREE.Vector3) {
    this.scene.add(o)
    this.air.push({ o, v, age: 0, life, fall, turn, size: 0.85 + Math.random() * 0.3 })
  }

  // Throws something from one person to the other, who catches it
  toss(from: number, to: number, name: PropName, done: () => void) {
    const [a, b] = [this.actors[from], this.actors[to]]
    if (this.still || !this.running || !a || !b) return done()
    const o = buildProp(name)
    a.play('toss')
    this.scene.add(o)
    o.visible = false
    this.flights.push({ o, from: a, to: b, at: -0.22, done })
  }

  private moveAir(dt: number) {
    this.air = this.air.filter((f) => {
      f.age += dt
      f.v.y -= f.fall * dt
      if (f.fall) f.v.x *= 1 - dt * 0.9
      f.o.position.addScaledVector(f.v, dt)
      f.o.rotation.x += f.turn.x * dt
      f.o.rotation.y += f.turn.y * dt
      f.o.rotation.z += f.turn.z * dt
      const p = f.age / f.life
      f.o.scale.setScalar(f.size * Math.max(0.001, Math.min(1, p * 7, (1 - p) * 4)))
      if (p < 1) return true
      this.scene.remove(f.o)
      disposeTree(f.o)
      return false
    })
    this.flights = this.flights.filter((f) => {
      const was = f.at
      f.at += dt / 0.85
      const p = Math.min(1, f.at)
      if (p < 0) return true
      if (was < 0.5 && p >= 0.5) f.to.play('catch')
      const [x0, x1] = [f.from.x ?? 0, f.to.x ?? 0]
      f.o.visible = true
      f.o.position.set(x0 + (x1 - x0) * p, 1.1 + Math.sin(p * Math.PI) * 1.05 - p * 0.15, 1.1)
      f.o.rotation.z = Math.sign(x0 - x1) * p * Math.PI * 2
      if (p < 1) return true
      this.scene.remove(f.o)
      disposeTree(f.o)
      f.done()
      return false
    })
  }

  // Two of them never stand closer than their own widths, whatever the page asked for
  private makeRoom() {
    const [a, b] = this.actors
    a?.stand(a.state.x ?? 0)
    if (!b) return
    const [ax, bx] = [a.state.x ?? 0, b.state.x ?? 0]
    const need = (a.halfWidth + b.halfWidth + 0.06) * this.perUnit
    const extra = Math.max(0, need - Math.abs(bx - ax)) / 2
    const way = Math.sign(bx - ax) || 1
    a.stand(ax - way * extra)
    b.stand(bx + way * extra)
  }

  private draw(dt: number) {
    const t = performance.now() / 1000
    this.makeRoom()
    for (const a of this.actors) a.update(t, dt, this.perUnit, this.look, this.still, this.spin)
    if (dt > 0) this.moveAir(dt)
    render(this.scene, this.camera, this.to)
  }

  private tick = (now: number) => {
    if (!this.running) return
    const took = now - this.last
    const dt = Math.min(0.05, took / 1000 || 0)
    this.last = now
    if (took < 250 && ++this.slow.frames > 0) this.slow.time += took
    if (this.slow.frames >= 45) {
      if (this.slow.time / 45 > 30 && sharpest > 1 && this.drawnAt === sharpest) sharpest = sharpest === 2 ? 1.4 : 1
      this.slow = { frames: 0, time: 0 }
    }
    if (this.drawnAt !== sharpest) this.resize()
    // A turned figure swings back round to face you
    this.spin = damp(Math.atan2(Math.sin(this.spin), Math.cos(this.spin)), 0, 0.9, dt)
    this.draw(dt)
    this.frame = requestAnimationFrame(this.tick)
  }

  private start() {
    if (this.still) return this.draw(0)
    if (this.running) return
    this.running = true
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  private pause() {
    this.running = false
    cancelAnimationFrame(this.frame)
  }

  dispose() {
    this.pause()
    this.cleanup.forEach((f) => f())
    this.actors.forEach((a) => a.dispose())
    for (const f of [...this.air, ...this.flights]) disposeTree(f.o)
  }
}

/* ─── Stills ───────────────────────────────────────────────── */

// Small pictures of characters, for lists and the maker's options: one per frame, so a panel of
// them doesn't stall the page, and each is kept.
let booth: { to: CanvasRenderingContext2D; scene: THREE.Scene; camera: THREE.OrthographicCamera } | null = null
const kept = new Map<string, string>()
const queue: (() => void)[] = []
let working = false

function work() {
  const job = queue.shift()
  if (!job) return void (working = false)
  job()
  requestAnimationFrame(work)
}

export type Shot = 'head' | 'full'

export function takePortrait(character: Character, person: Person, shot: Shot, px: number): string {
  const id = `${person}${encodeCharacter(character)}${shot}${px}`
  const have = kept.get(id)
  if (have) return have
  if (!booth) booth = { to: document.createElement('canvas').getContext('2d')!, scene: makeScene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60) }
  const { to, scene, camera } = booth
  const [tall, base, wide] = shot === 'head' ? [2.2, 0.5, 2.2] : [2.85, -0.1, 2.3]
  to.canvas.width = Math.round((px * wide) / tall)
  to.canvas.height = px
  Object.assign(camera, { left: -wide / 2, right: wide / 2, bottom: base, top: base + tall })
  camera.position.set(0, Math.sin(0.08) * 20, Math.cos(0.08) * 20)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()

  const f = buildFigure(character, person)
  f.root.rotation.y = person === 0 ? 0.22 : -0.22
  scene.add(f.root)
  render(scene, camera, to)
  const url = to.canvas.toDataURL('image/png')
  scene.remove(f.root)
  disposeFigure(f)
  if (kept.size > 400) kept.clear()
  kept.set(id, url)
  return url
}

export function requestPortrait(character: Character, person: Person, shot: Shot, px: number, done: (url: string) => void): () => void {
  let cancelled = false
  queue.push(() => {
    if (cancelled) return
    try {
      done(takePortrait(character, person, shot, px))
    } catch {
      // No WebGL: the plain circle stays
    }
  })
  if (!working) {
    working = true
    requestAnimationFrame(work)
  }
  return () => {
    cancelled = true
  }
}
