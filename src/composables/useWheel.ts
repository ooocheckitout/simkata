import { onMounted, onUnmounted, ref } from 'vue'
import presets from '../wheels.json'

export type WheelPreset = (typeof presets)[number]
type ConnectedWheel = { padIndex: number; preset: WheelPreset; key: string }
type UnsupportedPad = { name: string; key: string }
type FrameListener = (frameTime: number, wheelMissingOrChanged: boolean) => void

const VENDOR_PRODUCT_PATTERN = /Vendor: ([0-9a-f]{4}) Product: ([0-9a-f]{4})/i

export function vendorProductKey(padId: string) {
  const match = padId.match(VENDOR_PRODUCT_PATTERN)
  return match ? `${match[1]}:${match[2]}`.toLowerCase() : '????:????'
}

export function presetForKey(key: string) {
  return presets.find((preset) => `${preset.vendorId}:${preset.productId}` === key)
}

export function connectedPads() {
  return navigator.getGamepads().filter((pad): pad is Gamepad => pad !== null)
}

const wheel = ref<ConnectedWheel | null>(null)
const unsupportedPad = ref<UnsupportedPad | null>(null)
const steering = ref(0)
const frameTime = ref(0)
const frameListeners = new Set<FrameListener>()
let pollingStarted = false

function pollPadsEveryFrame() {
  frameTime.value = performance.now()
  const pads = connectedPads()
  let supported: ConnectedWheel | null = null
  let firstUnsupported: UnsupportedPad | null = null

  for (const pad of pads) {
    const key = vendorProductKey(pad.id)
    const preset = presetForKey(key)
    if (preset) {
      supported = { padIndex: pad.index, preset, key }
      break
    }
    firstUnsupported ??= { name: pad.id.replace(/\s*\(.*$/, '') || pad.id, key }
  }

  const wheelMissingOrChanged =
    !supported || supported.key !== wheel.value?.key || supported.padIndex !== wheel.value.padIndex
  wheel.value = supported
  unsupportedPad.value = supported ? null : firstUnsupported

  if (supported) {
    const rawSteering = pads.find((pad) => pad.index === supported.padIndex)!.axes[supported.preset.steeringAxis] ?? 0
    steering.value = supported.preset.invert ? -rawSteering : rawSteering
  }

  for (const listener of frameListeners) listener(frameTime.value, wheelMissingOrChanged)
  requestAnimationFrame(pollPadsEveryFrame)
}

export function useWheel(onFrame?: FrameListener) {
  if (!pollingStarted) {
    pollingStarted = true
    requestAnimationFrame(pollPadsEveryFrame)
  }
  if (onFrame) {
    onMounted(() => frameListeners.add(onFrame))
    onUnmounted(() => frameListeners.delete(onFrame))
  }
  return { wheel, unsupportedPad, steering, frameTime }
}
