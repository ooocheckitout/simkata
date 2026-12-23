import { ref } from 'vue'
import presets from '../wheels.json'

export type Role = 'steering' | 'throttle' | 'brake'
type AxisBinding = { pad: string; axis: number; from: number; to: number }
type Mapping = { steering: AxisBinding; throttle: AxisBinding | null; brake: AxisBinding | null }
export type Wheel = { key: string; name: string; steering: number; throttle: number; brake: number; rotation: number; mapping: Mapping }

export function vendorProductKey(padId: string) {
  const match = padId.match(/([0-9a-f]{4})(?: Product: |-)([0-9a-f]{4})/i)
  return match ? `${match[1]}:${match[2]}`.toLowerCase() : padId
}

export function presetFor(key: string) {
  return presets.find((preset) => `${preset.vendorId}:${preset.productId}` === key)
}

export function connectedPads() {
  return navigator.getGamepads().filter((pad): pad is Gamepad => pad !== null)
}

const MAPPINGS_KEY = 'mappings'
const savedMappings = ref<Record<string, Partial<Mapping>>>(JSON.parse(localStorage.getItem(MAPPINGS_KEY) ?? '{}'))

function defaultMapping(key: string): Mapping {
  const preset = presetFor(key)
  const bind = (axis: number, from: number): AxisBinding => ({ pad: key, axis, from, to: -from })
  if (!preset) return { steering: bind(0, -1), throttle: null, brake: null }
  const released = preset.invertPedals ? 1 : -1
  return { steering: bind(preset.steeringAxis, -1), throttle: bind(preset.throttleAxis, released), brake: bind(preset.brakeAxis, released) }
}

function readAxis(pads: Gamepad[], binding: AxisBinding | null) {
  const raw = binding && pads.find((pad) => vendorProductKey(pad.id) === binding.pad)?.axes[binding.axis]
  return typeof raw === 'number' ? Math.max(0, Math.min(1, (raw - binding!.from) / (binding!.to - binding!.from))) : null
}

function findWheelPad(pads: Gamepad[]) {
  const isKnown = (pad: Gamepad) => {
    const key = vendorProductKey(pad.id)
    return key in savedMappings.value || presetFor(key) !== undefined
  }
  return pads.find(isKnown) ?? pads.find((pad) => pad.mapping !== 'standard') ?? pads[0]
}

function readWheel(pads: Gamepad[]): Wheel | null {
  const pad = findWheelPad(pads)
  if (!pad) return null
  const key = vendorProductKey(pad.id)
  const preset = presetFor(key)
  const mapping = { ...defaultMapping(key), ...savedMappings.value[key] }
  const steering = readAxis(pads, mapping.steering)
  if (steering === null) return null
  return {
    key,
    name: preset?.name ?? nameOf(pad),
    steering: steering * 2 - 1,
    throttle: readAxis(pads, mapping.throttle) ?? 0,
    brake: readAxis(pads, mapping.brake) ?? 0,
    rotation: rotations.value[key] ?? preset?.rotation ?? DEFAULT_ROTATION,
    mapping,
  }
}

const nameOf = (pad: Gamepad) => pad.id.replace(/^[0-9a-f]{4}-[0-9a-f]{4}-|\s*\(.*$/gi, '') || pad.id

const REASSIGN_TRAVEL = 0.5
const RELEASED_WITHIN = 0.1
type AxisTravel = { rest: number; peak: number }
const reassigning = ref<Role | null>(null)
let travels = new Map<string, AxisTravel>()

function reassign(role: Role | null) {
  travels = new Map()
  reassigning.value = role
}

function detectAxis(pads: Gamepad[], role: Role): AxisBinding | null {
  for (const { id, axes } of pads) {
    const pad = vendorProductKey(id)
    for (const [axis, value] of axes.entries()) {
      const travel = travels.get(`${pad}/${axis}`) ?? { rest: value, peak: value }
      if (Math.abs(value - travel.rest) > Math.abs(travel.peak - travel.rest)) travel.peak = value
      travels.set(`${pad}/${axis}`, travel)
      if (Math.abs(travel.peak - travel.rest) < REASSIGN_TRAVEL) continue
      const right = Math.sign(travel.peak - travel.rest)
      if (role === 'steering') return { pad, axis, from: -right, to: right }
      if (Math.abs(value - travel.rest) <= RELEASED_WITHIN) return { pad, axis, from: travel.rest, to: travel.peak }
    }
  }
  return null
}

function reassignMovedAxis(pads: Gamepad[], key: string, role: Role) {
  const binding = detectAxis(pads, role)
  if (!binding) return
  savedMappings.value = { ...savedMappings.value, [key]: { ...savedMappings.value[key], [role]: binding } }
  localStorage.setItem(MAPPINGS_KEY, JSON.stringify(savedMappings.value))
  reassign(null)
}

const DEFAULT_ROTATION = 900
const ROTATION_LIMITS = { min: 90, max: 3600 }
const ROTATIONS_KEY = 'rotations'
const rotations = ref<Record<string, number>>(JSON.parse(localStorage.getItem(ROTATIONS_KEY) ?? '{}'))

function setRotation(key: string, degrees: number) {
  rotations.value = { ...rotations.value, [key]: Math.round(Math.max(ROTATION_LIMITS.min, Math.min(ROTATION_LIMITS.max, degrees))) }
  localStorage.setItem(ROTATIONS_KEY, JSON.stringify(rotations.value))
}

export const isFullyMapped = ({ mapping }: Wheel) => mapping.throttle !== null && mapping.brake !== null
export const degreesOf = (wheel: Wheel) => (wheel.steering * wheel.rotation) / 2
export const percentOf = (wheel: Wheel, degrees: number) => 50 + Math.max(-1, Math.min(1, (2 * degrees) / wheel.rotation)) * 50

const wheel = ref<Wheel | null>(null)
const frameTime = ref(0)
const settingsOpen = ref(false)

function readPadsEveryFrame() {
  const pads = connectedPads()
  wheel.value = readWheel(pads)
  if (wheel.value && reassigning.value) reassignMovedAxis(pads, wheel.value.key, reassigning.value)
  frameTime.value = performance.now()
  requestAnimationFrame(readPadsEveryFrame)
}

requestAnimationFrame(readPadsEveryFrame)

export function useWheel() {
  return { wheel, frameTime, settingsOpen, setRotation, reassigning, reassign }
}
