import type { Handling, Track } from './slotTracks.ts'

const PHYSICS_HZ = 600
const PIN_TO_CENTER = 18
const PIN_TO_REAR = 30
const PIN_TO_FRONT = 6
const YAW_INERTIA = 220
const MOTOR_ACCEL = 540
const MOTOR_BRAKE = 1500
const TOP_SPEED = 480
const FRONT_GRIP = 160
const TRACTION = 800
const LOAD_TRANSFER = 0.00025
const TIRE_STIFFNESS = 5
const TIRE_SHAPE = 1.3
const MIN_SLIP_SPEED = 30
const ROLLING_DRAG = 80
const DESLOT_DEGREES = 58
const REST_SPEED = 6
const REST_YAW_RATE = 0.4
const RESPAWN_MS = 1000
const HALF_TRACK_WIDTH = 10

const ARENA = { width: 1340, height: 700 }
export const VIEW_BOX = `0 0 ${ARENA.width} ${ARENA.height}`
const BARRIER_INSET = 30
export const ROAD_WIDTH = 50
export const EDGE_WIDTH = 4
const KERB_OFFSET = (ROAD_WIDTH + EDGE_WIDTH) / 2
const KERB_FROM_RADIANS = 0.6
const KERB_BLOCK = 11
const KERB_LEAD = 14
const KERB_RUN_OUT = 70
const SAME_CORNER_GAP = 90

type Sample = { x: number; y: number; heading: number; curvature: number }

type Kerb = { path: string; block: number }
type Stretch = { from: number; to: number; side: number }

export type Layout = { samples: Sample[]; path: string; kerbs: Kerb[]; handling: Handling }

const point = ({ x, y }: Vec) => `${x.toFixed(1)} ${y.toFixed(1)}`

function kerbAlong(samples: Sample[], { from, to, side }: Stretch): Kerb {
  const edge = samples.slice(from, to + 1).map((sample) => ({ x: sample.x - side * KERB_OFFSET * Math.sin(sample.heading), y: sample.y + side * KERB_OFFSET * Math.cos(sample.heading) }))
  const length = edge.slice(1).reduce((sum, { x, y }, index) => sum + Math.hypot(x - edge[index]!.x, y - edge[index]!.y), 0)
  const blocks = 2 * Math.round((length / KERB_BLOCK - 1) / 2) + 1
  return { path: `M${edge.map(point).join(' L')}`, block: length / blocks }
}

function kerbStretches(bends: Stretch[]): Stretch[] {
  const corners = joinStretches(bends, SAME_CORNER_GAP)
  const apexes = corners.map(({ from, to, side }) => ({ from: from - KERB_LEAD, to: to + KERB_LEAD, side }))
  const exits = corners.map(({ to, side }) => ({ from: to - KERB_LEAD, to: to + KERB_RUN_OUT, side: -side }))
  return [1, -1].flatMap((side) => joinStretches([...apexes, ...exits].filter((stretch) => stretch.side === side).sort((a, b) => a.from - b.from), KERB_LEAD))
}

function joinStretches(stretches: Stretch[], gap: number) {
  const joined: Stretch[] = []
  for (const stretch of stretches) {
    const last = joined.at(-1)
    if (last && last.side === stretch.side && stretch.from - last.to <= gap) last.to = Math.max(last.to, stretch.to)
    else joined.push({ ...stretch })
  }
  return joined
}

export function layOut(track: Track): Layout {
  const { corners } = track
  const bends = corners.map(([x, y, radius], index) => {
    const [fromX, fromY] = corners.at(index - 1)!
    const [toX, toY] = corners[(index + 1) % corners.length]!
    const heading = Math.atan2(y - fromY, x - fromX)
    const exitHeading = Math.atan2(toY - y, toX - x)
    const turn = Math.atan2(Math.sin(exitHeading - heading), Math.cos(exitHeading - heading))
    const reach = radius * Math.tan(Math.abs(turn) / 2)
    return {
      heading,
      turn,
      radius,
      entry: { x: x - reach * Math.cos(heading), y: y - reach * Math.sin(heading) },
      exit: { x: x + reach * Math.cos(exitHeading), y: y + reach * Math.sin(exitHeading) },
    }
  })

  const samples: Sample[] = []
  const kerbedBends: Stretch[] = []
  const addStraight = (from: Vec, to: Vec, heading: number) => {
    const length = (to.x - from.x) * Math.cos(heading) + (to.y - from.y) * Math.sin(heading)
    if (length < -1) throw new Error(`${track.name}: corners overlap near ${from.x.toFixed()}, ${from.y.toFixed()}`)
    const steps = Math.round(length)
    for (let step = 0; step < steps; step++) samples.push({ x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps, heading, curvature: 0 })
  }

  const [lastX, lastY] = corners.at(-1)!
  const [firstX, firstY] = corners[0]!
  const start = { x: lastX + (firstX - lastX) * track.startFraction, y: lastY + (firstY - lastY) * track.startFraction }
  let from = start
  let heading = bends[0]!.heading
  for (const { entry, exit, turn, radius } of bends) {
    addStraight(from, entry, heading)
    const signedRadius = Math.sign(turn) * radius
    const steps = Math.round(Math.abs(turn) * radius)
    if (Math.abs(turn) > KERB_FROM_RADIANS) kerbedBends.push({ from: samples.length, to: samples.length + steps, side: Math.sign(turn) })
    for (let step = 0; step < steps; step++) {
      const turned = heading + (turn * step) / steps
      samples.push({
        x: entry.x + signedRadius * (Math.sin(turned) - Math.sin(heading)),
        y: entry.y - signedRadius * (Math.cos(turned) - Math.cos(heading)),
        heading: turned,
        curvature: 1 / signedRadius,
      })
    }
    from = exit
    heading += turn
  }
  addStraight(from, start, heading)

  const arc = ({ radius, turn, exit }: (typeof bends)[number]) => `A${radius} ${radius} 0 0 ${turn > 0 ? 1 : 0} ${point(exit)}`
  return {
    samples,
    path: `M${point(start)} ${bends.map((bend) => `L${point(bend.entry)} ${arc(bend)}`).join(' ')} Z`,
    kerbs: kerbStretches(kerbedBends).map((stretch) => kerbAlong(samples, stretch)),
    handling: track.handling,
  }
}

const sampleAt = (layout: Layout, s: number) => layout.samples[Math.min(layout.samples.length - 1, Math.floor(s))]!

type Vec = { x: number; y: number }
const vec = (x: number, y: number): Vec => ({ x, y })
const along = (angle: number) => vec(Math.cos(angle), Math.sin(angle))
const across = (angle: number) => vec(-Math.sin(angle), Math.cos(angle))
const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y
const cross = (a: Vec, b: Vec) => a.x * b.y - a.y * b.x
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

type Free = { x: number; y: number; vx: number; vy: number; offMs: number }

export type Car = {
  s: number
  v: number
  yaw: number
  yawRate: number
  free: Free | null
  rearSlip: number
  lateral: number
  longitudinal: number
}

export const parkedAt = (layout: Layout, s: number): Car => ({ s, v: 0, yaw: sampleAt(layout, s).heading, yawRate: 0, free: null, rearSlip: 0, lateral: 0, longitudinal: 0 })

const PEAK_SLIP = Math.tan(Math.PI / (2 * TIRE_SHAPE)) / TIRE_STIFFNESS

function tire(velocity: Vec, yaw: number, grip: number, drive: number) {
  const forward = dot(velocity, along(yaw))
  const sideways = dot(velocity, across(yaw))
  const longitudinal = clamp(drive, TRACTION)
  const slip = Math.atan2(sideways, Math.max(Math.abs(forward), MIN_SLIP_SPEED))
  const lateral = -grip * Math.sqrt(1 - (longitudinal / TRACTION) ** 2) * Math.sin(TIRE_SHAPE * Math.atan(TIRE_STIFFNESS * slip))
  return { longitudinal, lateral, slip: Math.abs(slip) / PEAK_SLIP }
}

function solve3(matrix: number[][], rhs: number[]) {
  const rows = matrix.map((row, i) => [...row, rhs[i]!])
  for (let col = 0; col < 3; col++) {
    let pivot = col
    for (let row = col + 1; row < 3; row++) if (Math.abs(rows[row]![col]!) > Math.abs(rows[pivot]![col]!)) pivot = row
    ;[rows[col], rows[pivot]] = [rows[pivot]!, rows[col]!]
    for (let row = 0; row < 3; row++) {
      if (row === col) continue
      const factor = rows[row]![col]! / rows[col]![col]!
      for (let k = col; k < 4; k++) rows[row]![k]! -= factor * rows[col]![k]!
    }
  }
  return rows.map((row, i) => row[3]! / row[i]!)
}

function slotted(layout: Layout, car: Car, throttle: number, dt: number): Car {
  const track = sampleAt(layout, car.s)
  const t = along(track.heading)
  const n = across(track.heading)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const a = PIN_TO_CENTER

  const rearVelocity = vec(car.v * t.x - PIN_TO_REAR * car.yawRate * nb.x, car.v * t.y - PIN_TO_REAR * car.yawRate * nb.y)
  const pull = throttle - dot(rearVelocity, b) / TOP_SPEED
  const grip = layout.handling.rearGrip * (1 + LOAD_TRANSFER * car.longitudinal)
  const rear = tire(rearVelocity, car.yaw, grip, pull * (pull > 0 ? MOTOR_ACCEL : MOTOR_BRAKE))
  const force = vec(rear.longitudinal * b.x + rear.lateral * nb.x, rear.longitudinal * b.y + rear.lateral * nb.y)
  const torque = -(PIN_TO_REAR - a) * rear.lateral - layout.handling.swingDamping * (car.yawRate - car.v * track.curvature)

  const v2k = car.v * car.v * track.curvature
  const w2 = car.yawRate * car.yawRate
  const [pinAccel, yawAccel] = solve3(
    [
      [t.x, -a * nb.x, -n.x],
      [t.y, -a * nb.y, -n.y],
      [0, YAW_INERTIA, -a * cross(b, n)],
    ],
    [force.x - v2k * n.x - a * w2 * b.x, force.y - v2k * n.y - a * w2 * b.y, torque],
  ) as [number, number, number]

  const centerAccel = vec(
    pinAccel * t.x + v2k * n.x - a * yawAccel * nb.x + a * w2 * b.x,
    pinAccel * t.y + v2k * n.y - a * yawAccel * nb.y + a * w2 * b.y,
  )
  const v = Math.max(0, car.v + pinAccel * dt)
  const yawRate = car.yawRate + yawAccel * dt
  const next: Car = {
    ...car,
    s: car.s + v * dt,
    v,
    yaw: car.yaw + yawRate * dt,
    yawRate,
    rearSlip: rear.slip,
    lateral: dot(centerAccel, nb),
    longitudinal: dot(centerAccel, b),
  }
  const angle = ((next.yaw - sampleAt(layout, next.s).heading) * 180) / Math.PI
  return Math.abs(angle) > DESLOT_DEGREES ? deslot(layout, next) : next
}

function deslot(layout: Layout, car: Car): Car {
  const track = sampleAt(layout, car.s)
  const t = along(track.heading)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  return {
    ...car,
    free: {
      x: track.x - PIN_TO_CENTER * b.x,
      y: track.y - PIN_TO_CENTER * b.y,
      vx: car.v * t.x - PIN_TO_CENTER * car.yawRate * nb.x,
      vy: car.v * t.y - PIN_TO_CENTER * car.yawRate * nb.y,
      offMs: 0,
    },
  }
}

const insideBarrier = (value: number, from: number, size: number) => Math.max(from + BARRIER_INSET, Math.min(from + size - BARRIER_INSET, value))

function sliding(layout: Layout, car: Car, dt: number): Car {
  const free = car.free!
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const pointVelocity = (offset: number) => vec(free.vx - car.yawRate * offset * b.y, free.vy + car.yawRate * offset * b.x)
  const rolling = (velocity: Vec) => -ROLLING_DRAG * clamp(dot(velocity, b) / MIN_SLIP_SPEED, 1)
  const frontOffset = PIN_TO_CENTER - PIN_TO_FRONT
  const rearOffset = PIN_TO_CENTER - PIN_TO_REAR
  const front = tire(pointVelocity(frontOffset), car.yaw, FRONT_GRIP, rolling(pointVelocity(frontOffset)))
  const rear = tire(pointVelocity(rearOffset), car.yaw, layout.handling.rearGrip, rolling(pointVelocity(rearOffset)))
  const longitudinal = front.longitudinal + rear.longitudinal
  const lateral = front.lateral + rear.lateral
  const torque = frontOffset * front.lateral + rearOffset * rear.lateral

  const vx = free.vx + (longitudinal * b.x + lateral * nb.x) * dt
  const vy = free.vy + (longitudinal * b.y + lateral * nb.y) * dt
  const yawRate = car.yawRate + (torque / YAW_INERTIA) * dt
  const resting = Math.hypot(vx, vy) < REST_SPEED && Math.abs(yawRate) < REST_YAW_RATE
  const offMs = free.offMs + dt * 1000
  if (offMs >= RESPAWN_MS) return parkedAt(layout, car.s)

  const freeX = free.x + vx * dt
  const freeY = free.y + vy * dt
  const x = insideBarrier(freeX, 0, ARENA.width)
  const y = insideBarrier(freeY, 0, ARENA.height)
  return {
    ...car,
    yaw: car.yaw + (resting ? 0 : yawRate * dt),
    yawRate: resting ? 0 : yawRate,
    free: { x, y, vx: resting || x !== freeX ? 0 : vx, vy: resting || y !== freeY ? 0 : vy, offMs },
    rearSlip: rear.slip,
    lateral: 0,
    longitudinal: 0,
  }
}

export function drive(layout: Layout, car: Car, throttle: number, dt: number): Car {
  const steps = Math.max(1, Math.round(dt * PHYSICS_HZ))
  let next = car
  for (let step = 0; step < steps; step++) next = next.free ? sliding(layout, next, dt / steps) : slotted(layout, next, throttle, dt / steps)
  return next
}

export function poseOf(layout: Layout, car: Car) {
  const b = along(car.yaw)
  const pin = car.free ? vec(car.free.x + PIN_TO_CENTER * b.x, car.free.y + PIN_TO_CENTER * b.y) : sampleAt(layout, car.s)
  return { x: pin.x, y: pin.y, degrees: (car.yaw * 180) / Math.PI }
}

export function rearWheelsOf(layout: Layout, car: Car) {
  const pose = poseOf(layout, car)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const axle = vec(pose.x - PIN_TO_REAR * b.x, pose.y - PIN_TO_REAR * b.y)
  return [-1, 1].map((side) => vec(axle.x + side * HALF_TRACK_WIDTH * nb.x, axle.y + side * HALF_TRACK_WIDTH * nb.y))
}
