import { ref } from 'vue'
import supportedWheels from '../wheels.json'

type Wheel = { key: string; name: string; steering: number }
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
    const rawSteering = pad.axes[supported.steeringAxis] ?? 0
    return { key, name: supported.name, steering: supported.invert ? -rawSteering : rawSteering }
  }
  return null
}

function describePad(pad: Gamepad): UnsupportedPad {
  return { key: vendorProductKey(pad.id), name: pad.id.replace(/\s*\(.*$/, '') || pad.id }
}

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
  return { wheel, unsupportedPad, frameTime }
}
