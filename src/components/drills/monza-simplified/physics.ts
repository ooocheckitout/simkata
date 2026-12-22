import { ARENA, sampleAt, type Vec } from './track.ts'

const PHYSICS_HZ = 600
const PIN_TO_CENTER = 18
const PIN_TO_REAR = 30
const YAW_INERTIA = 220
const MOTOR_ACCEL = 540
const MOTOR_BRAKE = 1500
const BRAKE_FADE_IN_SLIDE = 4
const TOP_SPEED = 480
const TRACTION = 800
const REAR_GRIP = 210
const LOAD_TRANSFER = 0.00025
const SWING_DAMPING = 200
const TIRE_BITE = 6.5
const SLIP_AT_LIMIT = 0.526
const MIN_SLIP_SPEED = 30
const DESLOT_DEGREES = 58
const CRASH_FRICTION = 280
const CRASH_SPIN_LOSS = 3
const BARRIER_INSET = 30
const RESPAWN_MS = 1000
const PIN_TO_REAR_TIRES = 31
const HALF_TRACK_WIDTH = 12

const vec = (x: number, y: number): Vec => ({ x, y })
const along = (angle: number) => vec(Math.cos(angle), Math.sin(angle))
const across = (angle: number) => vec(-Math.sin(angle), Math.cos(angle))

type Free = { x: number; y: number; vx: number; vy: number; offMs: number }
export type Car = { s: number; v: number; yaw: number; yawRate: number; free: Free | null; rearSlip: number; longitudinal: number }

export const parkedAt = (s: number): Car => ({ s, v: 0, yaw: sampleAt(s).heading, yawRate: 0, free: null, rearSlip: 0, longitudinal: 0 })

function motor(throttle: number, forward: number, cosTail: number) {
  const pull = throttle - forward / TOP_SPEED
  return pull > 0 ? pull * MOTOR_ACCEL : Math.max(-TRACTION, pull * MOTOR_BRAKE) * cosTail ** BRAKE_FADE_IN_SLIDE
}

function slotted(car: Car, throttle: number, dt: number): Car {
  const { heading, curvature } = sampleAt(car.s)
  const sin = Math.sin(car.yaw - heading)
  const cos = Math.cos(car.yaw - heading)
  const forward = car.v * cos
  const slip = Math.atan2(-car.v * sin - PIN_TO_REAR * car.yawRate, Math.max(Math.abs(forward), MIN_SLIP_SPEED))

  const drive = motor(throttle, forward, cos)
  const grip = REAR_GRIP * (1 + LOAD_TRANSFER * car.longitudinal)
  const side = -grip * Math.sqrt(1 - (drive / TRACTION) ** 2) * Math.tanh(TIRE_BITE * slip)

  const pull = drive * cos - side * sin - PIN_TO_CENTER * car.yawRate ** 2 * cos
  const throwOut = PIN_TO_CENTER * cos * car.v ** 2 * curvature
  const damping = SWING_DAMPING * (car.yawRate - car.v * curvature)
  const yawAccel = (throwOut - PIN_TO_REAR * side - damping - PIN_TO_CENTER * sin * pull) / (YAW_INERTIA + (PIN_TO_CENTER * cos) ** 2)

  const pinAccel = pull - PIN_TO_CENTER * sin * yawAccel
  const longitudinal = pinAccel * cos + car.v ** 2 * curvature * sin + PIN_TO_CENTER * car.yawRate ** 2

  const v = Math.max(0, car.v + pinAccel * dt)
  const yawRate = car.yawRate + yawAccel * dt
  const next: Car = { ...car, s: car.s + v * dt, v, yaw: car.yaw + yawRate * dt, yawRate, rearSlip: Math.abs(slip) / SLIP_AT_LIMIT, longitudinal }
  const angle = ((next.yaw - sampleAt(next.s).heading) * 180) / Math.PI
  return Math.abs(angle) > DESLOT_DEGREES ? deslot(next) : next
}

function deslot(car: Car): Car {
  const track = sampleAt(car.s)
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

const insideBarrier = (value: number, size: number) => Math.max(BARRIER_INSET, Math.min(size - BARRIER_INSET, value))

function sliding(car: Car, dt: number): Car {
  const free = car.free!
  const offMs = free.offMs + dt * 1000
  if (offMs >= RESPAWN_MS) return parkedAt(car.s)
  const speed = Math.hypot(free.vx, free.vy)
  const kept = speed === 0 ? 0 : Math.max(0, 1 - (CRASH_FRICTION * dt) / speed)
  const vx = free.vx * kept
  const vy = free.vy * kept
  const yawRate = car.yawRate * (1 - CRASH_SPIN_LOSS * dt)
  return {
    ...car,
    yaw: car.yaw + yawRate * dt,
    yawRate,
    free: { x: insideBarrier(free.x + vx * dt, ARENA.width), y: insideBarrier(free.y + vy * dt, ARENA.height), vx, vy, offMs },
  }
}

export function drive(car: Car, throttle: number, dt: number): Car {
  const steps = Math.max(1, Math.round(dt * PHYSICS_HZ))
  let next = car
  for (let step = 0; step < steps; step++) next = next.free ? sliding(next, dt / steps) : slotted(next, throttle, dt / steps)
  return next
}

export function poseOf(car: Car) {
  const b = along(car.yaw)
  const pin = car.free ? vec(car.free.x + PIN_TO_CENTER * b.x, car.free.y + PIN_TO_CENTER * b.y) : sampleAt(car.s)
  return { x: pin.x, y: pin.y, degrees: (car.yaw * 180) / Math.PI }
}

export function rearWheelsOf(car: Car) {
  const pose = poseOf(car)
  const b = along(car.yaw)
  const nb = across(car.yaw)
  const axle = vec(pose.x - PIN_TO_REAR_TIRES * b.x, pose.y - PIN_TO_REAR_TIRES * b.y)
  return [-1, 1].map((side) => vec(axle.x + side * HALF_TRACK_WIDTH * nb.x, axle.y + side * HALF_TRACK_WIDTH * nb.y))
}
