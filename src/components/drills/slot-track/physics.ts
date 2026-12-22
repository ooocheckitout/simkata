import { ARENA, sampleAt, type Track, type Vec } from './track.ts'

const PHYSICS_HZ = 600
const PIN_TO_CENTER = 18
const PIN_TO_REAR = 30
const CENTER_TO_REAR = PIN_TO_REAR - PIN_TO_CENTER
const YAW_INERTIA = 220
const SWING_DAMPING = 200
const MIN_SLIP_SPEED = 30
const TOP_SPEED = 480
const MOTOR_ACCEL = 540
const MOTOR_BRAKE = 1200
const WHEEL_INERTIA = 0.3
const REAR_GRIP = 210
const FRONT_GRIP = (REAR_GRIP * CENTER_TO_REAR) / PIN_TO_CENTER
const FORWARD_GRIP = 1.5
const TIRE_BITE = 6.5
const SLIP_AT_LIMIT = 0.526
const LOAD_TRANSFER = 0.0008
const BREAKAWAY_SLIP = 0.3
const BREAKAWAY_LOSS = 0.2
const BREAKAWAY_SHARPNESS = 3
const LIFT_BRAKE_LIMIT = 800
const LIFT_BRAKE_FADE_IN_SLIDE = 4
const LIFT_LOAD_TRANSFER = 0.00025
const DESLOT_DEGREES = 58
const BARRIER_INSET = 30
const RESPAWN_MS = 1000
const PIN_TO_REAR_TIRES = 31
const HALF_TRACK_WIDTH = 12

const vec = (x: number, y: number): Vec => ({ x, y })
const along = (angle: number) => vec(Math.cos(angle), Math.sin(angle))
const across = (angle: number) => vec(-Math.sin(angle), Math.cos(angle))

type Free = { x: number; y: number; vx: number; vy: number; offMs: number }
export type Car = { s: number; v: number; yaw: number; yawRate: number; free: Free | null; rearSlip: number; wheelSpeed: number; longitudinal: number }

export const parkedAt = (track: Track, s: number): Car => ({ s, v: 0, yaw: sampleAt(track, s).heading, yawRate: 0, free: null, rearSlip: 0, wheelSpeed: 0, longitudinal: 0 })

type TireState = { throttle: number; forwardSpeed: number; cosTail: number; slip: number; longitudinal: number; wheelSpeed: number; dt: number }

const gripKeptAt = (slip: number) => 1 - BREAKAWAY_LOSS * Math.tanh(BREAKAWAY_SHARPNESS * Math.max(0, slip - BREAKAWAY_SLIP))

const gripUsedAt = (slip: number) => Math.tanh(TIRE_BITE * slip) * gripKeptAt(slip)

function drivenTire({ throttle, forwardSpeed, slip, longitudinal, wheelSpeed, dt }: TireState) {
  const rollingSpeed = Math.max(forwardSpeed, wheelSpeed, MIN_SLIP_SPEED)
  const forwardSlip = (wheelSpeed - forwardSpeed) / rollingSpeed
  const sideSlip = (Math.tan(slip) * Math.max(forwardSpeed, MIN_SLIP_SPEED)) / rollingSpeed
  const totalSlip = Math.hypot(forwardSlip, sideSlip, Number.EPSILON)
  const grip = REAR_GRIP * (1 + LOAD_TRANSFER * longitudinal) * gripUsedAt(totalSlip)
  const drive = (FORWARD_GRIP * grip * forwardSlip) / totalSlip
  const pull = throttle - wheelSpeed / TOP_SPEED
  const motor = pull * (pull > 0 ? MOTOR_ACCEL : MOTOR_BRAKE)
  return {
    drive,
    side: (-grip * sideSlip) / totalSlip,
    rearSlip: totalSlip / SLIP_AT_LIMIT,
    wheelSpeed: Math.max(0, wheelSpeed + ((motor - drive) / WHEEL_INERTIA) * dt),
  }
}

function brakingTire({ throttle, forwardSpeed, cosTail, slip, longitudinal }: TireState) {
  const drive = Math.max(-LIFT_BRAKE_LIMIT, (throttle - forwardSpeed / TOP_SPEED) * MOTOR_BRAKE) * cosTail ** LIFT_BRAKE_FADE_IN_SLIDE
  const grip = REAR_GRIP * (1 + LIFT_LOAD_TRANSFER * longitudinal)
  const side = -grip * Math.sqrt(1 - (drive / LIFT_BRAKE_LIMIT) ** 2) * Math.tanh(TIRE_BITE * slip) * gripKeptAt(Math.abs(slip))
  return { drive, side, rearSlip: Math.abs(slip) / SLIP_AT_LIMIT, wheelSpeed: forwardSpeed }
}

const rearTire = (state: TireState) => (state.throttle > state.forwardSpeed / TOP_SPEED ? drivenTire(state) : brakingTire(state))

function slotted(track: Track, car: Car, throttle: number, dt: number): Car {
  const { heading, curvature } = sampleAt(track, car.s)
  const sin = Math.sin(car.yaw - heading)
  const cos = Math.cos(car.yaw - heading)
  const forward = car.v * cos
  const slip = Math.atan2(-car.v * sin - PIN_TO_REAR * car.yawRate, Math.max(Math.abs(forward), MIN_SLIP_SPEED))

  const { drive, side, rearSlip, wheelSpeed } = rearTire({ throttle, forwardSpeed: forward, cosTail: cos, slip, longitudinal: car.longitudinal, wheelSpeed: car.wheelSpeed, dt })

  const pull = drive * cos - side * sin - PIN_TO_CENTER * car.yawRate ** 2 * cos
  const throwOut = PIN_TO_CENTER * cos * car.v ** 2 * curvature
  const damping = SWING_DAMPING * (car.yawRate - car.v * curvature)
  const yawAccel = (throwOut - PIN_TO_REAR * side - damping - PIN_TO_CENTER * sin * pull) / (YAW_INERTIA + (PIN_TO_CENTER * cos) ** 2)

  const pinAccel = pull - PIN_TO_CENTER * sin * yawAccel
  const longitudinal = pinAccel * cos + car.v ** 2 * curvature * sin + PIN_TO_CENTER * car.yawRate ** 2

  const v = Math.max(0, car.v + pinAccel * dt)
  const yawRate = car.yawRate + yawAccel * dt
  const next: Car = { ...car, s: car.s + v * dt, v, yaw: car.yaw + yawRate * dt, yawRate, rearSlip, wheelSpeed, longitudinal }
  const angle = ((next.yaw - sampleAt(track, next.s).heading) * 180) / Math.PI
  return Math.abs(angle) > DESLOT_DEGREES ? deslot(track, next) : next
}

function deslot(track: Track, car: Car): Car {
  const slot = sampleAt(track, car.s)
  const t = along(slot.heading)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  return {
    ...car,
    free: {
      x: slot.x - PIN_TO_CENTER * b.x,
      y: slot.y - PIN_TO_CENTER * b.y,
      vx: car.v * t.x - PIN_TO_CENTER * car.yawRate * nb.x,
      vy: car.v * t.y - PIN_TO_CENTER * car.yawRate * nb.y,
      offMs: 0,
    },
  }
}

const insideBarrier = (value: number, size: number) => Math.max(BARRIER_INSET, Math.min(size - BARRIER_INSET, value))

function lockedRearWheel(forwardSpeed: number, sideSpeed: number) {
  const speed = Math.hypot(forwardSpeed, sideSpeed, Number.EPSILON)
  const force = ((REAR_GRIP / 2) * gripUsedAt(Math.min(1, speed / MIN_SLIP_SPEED))) / speed
  return { drive: -FORWARD_GRIP * force * forwardSpeed, side: -force * sideSpeed }
}

function rollingFrontWheel(forwardSpeed: number, sideSpeed: number) {
  const slip = Math.atan2(Math.abs(sideSpeed), Math.max(Math.abs(forwardSpeed), MIN_SLIP_SPEED))
  return { drive: 0, side: -Math.sign(sideSpeed) * (FRONT_GRIP / 2) * gripUsedAt(slip) }
}

const WHEELS = [-HALF_TRACK_WIDTH, HALF_TRACK_WIDTH].flatMap((right) => [
  { ahead: PIN_TO_CENTER, right, grip: rollingFrontWheel },
  { ahead: -CENTER_TO_REAR, right, grip: lockedRearWheel },
])

function sliding(track: Track, car: Car, dt: number): Car {
  const free = car.free!
  const offMs = free.offMs + dt * 1000
  if (offMs >= RESPAWN_MS) return parkedAt(track, car.s)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const forward = free.vx * b.x + free.vy * b.y
  const sideways = free.vx * nb.x + free.vy * nb.y

  let drive = 0
  let side = 0
  let torque = -SWING_DAMPING * car.yawRate
  for (const { ahead, right, grip } of WHEELS) {
    const force = grip(forward - car.yawRate * right, sideways + car.yawRate * ahead)
    drive += force.drive
    side += force.side
    torque += ahead * force.side - right * force.drive
  }

  const yawRate = car.yawRate + (torque / YAW_INERTIA) * dt
  const x = insideBarrier(free.x + (free.vx + (drive * b.x + side * nb.x) * dt) * dt, ARENA.width)
  const y = insideBarrier(free.y + (free.vy + (drive * b.y + side * nb.y) * dt) * dt, ARENA.height)
  return {
    ...car,
    yaw: car.yaw + yawRate * dt,
    yawRate,
    rearSlip: Math.min(1, Math.hypot(forward, sideways - CENTER_TO_REAR * car.yawRate) / MIN_SLIP_SPEED) / SLIP_AT_LIMIT,
    free: { x, y, vx: (x - free.x) / dt, vy: (y - free.y) / dt, offMs },
  }
}

export function drive(track: Track, car: Car, throttle: number, dt: number): Car {
  const steps = Math.max(1, Math.round(dt * PHYSICS_HZ))
  let next = car
  for (let step = 0; step < steps; step++) next = next.free ? sliding(track, next, dt / steps) : slotted(track, next, throttle, dt / steps)
  return next
}

export function poseOf(track: Track, car: Car) {
  const b = along(car.yaw)
  const pin = car.free ? vec(car.free.x + PIN_TO_CENTER * b.x, car.free.y + PIN_TO_CENTER * b.y) : sampleAt(track, car.s)
  return { x: pin.x, y: pin.y, degrees: (car.yaw * 180) / Math.PI }
}

export function rearWheelsOf(track: Track, car: Car) {
  const pose = poseOf(track, car)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const axle = vec(pose.x - PIN_TO_REAR_TIRES * b.x, pose.y - PIN_TO_REAR_TIRES * b.y)
  return [-1, 1].map((side) => vec(axle.x + side * HALF_TRACK_WIDTH * nb.x, axle.y + side * HALF_TRACK_WIDTH * nb.y))
}
