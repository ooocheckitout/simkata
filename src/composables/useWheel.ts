import { ref } from 'vue'
import supportedWheels from '../wheels.json'

export type Wheel = { key: string; name: string; steering: number; throttle: number; brake: number; rotation: number }
type UnsupportedPad = { key: string; name: string }

export function vendorProductKey(padId: string) {
  const match = padId.match(/Vendor: ([0-9a-f]{4}) Product: ([0-9a-f]{4})/i)
  return match ? `${match[1]}:${match[2]}`.toLowerCase() : '????:????'
}

export function supportedWheelFor(key: string) {
  return supportedWheels.find((supported) => `${supported.vendorId}:${supported.productId}` === key)
}

export function connectedPads() {
  return navigator.getGamepads().filter((pad): pad is Gamepad => pad !== null)
}

function findSupportedWheel(pads: Gamepad[]): Wheel | null {
  for (const pad of pads) {
    const key = vendorProductKey(pad.id)
    const supported = supportedWheelFor(key)
    if (!supported) continue
    const rawSteering = pad.axes[supported.steeringAxis]
    return {
      key,
      name: supported.name,
      steering: supported.invertSteering ? -rawSteering : rawSteering,
      throttle: pedalOf(pad.axes[supported.throttleAxis], supported.invertPedals),
      brake: pedalOf(pad.axes[supported.brakeAxis], supported.invertPedals),
      rotation: rotations.value[key] ?? supported.rotation,
    }
  }
  return null
}

const pedalOf = (axis: number, inverted: boolean) => ((inverted ? -axis : axis) + 1) / 2

function describePad(pad: Gamepad): UnsupportedPad {
  return { key: vendorProductKey(pad.id), name: pad.id.replace(/\s*\(.*$/, '') || pad.id }
}

const ROTATION_LIMITS = { min: 90, max: 3600 }
const ROTATIONS_KEY = 'rotations'
const rotations = ref<Record<string, number>>(JSON.parse(localStorage.getItem(ROTATIONS_KEY) ?? '{}'))

function setRotation(key: string, degrees: number) {
  rotations.value = { ...rotations.value, [key]: Math.round(Math.max(ROTATION_LIMITS.min, Math.min(ROTATION_LIMITS.max, degrees))) }
  localStorage.setItem(ROTATIONS_KEY, JSON.stringify(rotations.value))
}

export const degreesOf = (wheel: Wheel) => (wheel.steering * wheel.rotation) / 2
export const percentOf = (wheel: Wheel, degrees: number) => 50 + Math.max(-1, Math.min(1, (2 * degrees) / wheel.rotation)) * 50

const wheel = ref<Wheel | null>(null)
const unsupportedPad = ref<UnsupportedPad | null>(null)
const frameTime = ref(0)

function readPadsEveryFrame() {
  const pads = connectedPads()
  wheel.value = findSupportedWheel(pads)
  unsupportedPad.value = !wheel.value && pads[0] ? describePad(pads[0]) : null
  frameTime.value = performance.now()
  requestAnimationFrame(readPadsEveryFrame)
}

requestAnimationFrame(readPadsEveryFrame)

export function useWheel() {
  return { wheel, unsupportedPad, frameTime, setRotation }
}
