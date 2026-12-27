import { computed, ref, shallowRef, watch } from 'vue'
import presets from '../wheels.json'

export type Role = 'steering' | 'throttle' | 'brake'
export type Slot = 'steering' | 'pedals'
export type Device = { key: string; name: string }
type AxisBinding = { axis: number; from: number; to: number }
type Bindings = Partial<Record<Role, AxisBinding>>
type Selection = { key: string; selectedBy: 'auto' | 'user' } | null
export type DeviceSetup = {
  devices: { id: string; mapping: string; axes: number; buttons: number }[]
  steering: Selection
  pedals: Selection
  bindings: Record<Role, AxisBinding | null>
}
export type Wheel = Device & { steering: number; throttle: number; brake: number; rotation: number }

const SLOT_OF: Record<Role, Slot> = { steering: 'steering', throttle: 'pedals', brake: 'pedals' }

function stored<T>(storageKey: string, fallback: T) {
  const value = shallowRef<T>(JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? fallback)
  watch(value, (next) => localStorage.setItem(storageKey, JSON.stringify(next)), { flush: 'sync' })
  return value
}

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

const nameOf = (pad: Gamepad) => pad.id.replace(/^[0-9a-f]{4}-[0-9a-f]{4}-|\s*\(.*$/gi, '') || pad.id

function deviceOf(pad: Gamepad): Device {
  const key = vendorProductKey(pad.id)
  return { key, name: presetFor(key)?.name ?? nameOf(pad) }
}

const connectedDevices = shallowRef<Device[]>([])
const refreshConnectedDevices = () => { connectedDevices.value = connectedPads().map(deviceOf) }
refreshConnectedDevices()
addEventListener('gamepadconnected', refreshConnectedDevices)
addEventListener('gamepaddisconnected', refreshConnectedDevices)

const chosenDevices = stored<Record<Slot, Device | null>>('devices', { steering: null, pedals: null })
const onlyDevice = computed(() => (connectedDevices.value.length === 1 ? connectedDevices.value[0]! : null))
const selectedDevices = computed(() => ({
  steering: chosenDevices.value.steering ?? onlyDevice.value,
  pedals: chosenDevices.value.pedals ?? onlyDevice.value,
}))
const savedBindings = stored<Record<string, Bindings>>('bindings', {})

function selectDevice(slot: Slot, device: Device) {
  reassign(null)
  chosenDevices.value = { ...chosenDevices.value, [slot]: device }
}

function presetBindings(key: string): Bindings {
  const preset = presetFor(key)
  if (!preset) return {}
  const bind = (axis: number, from: number): AxisBinding => ({ axis, from, to: -from })
  const released = preset.invertPedals ? 1 : -1
  return { steering: bind(preset.steeringAxis, -1), throttle: bind(preset.throttleAxis, released), brake: bind(preset.brakeAxis, released) }
}

function bindingOf(role: Role): AxisBinding | null {
  const device = selectedDevices.value[SLOT_OF[role]]
  return (device && { ...presetBindings(device.key), ...savedBindings.value[device.key] }[role]) ?? null
}

const bindings = computed(() => ({ steering: bindingOf('steering'), throttle: bindingOf('throttle'), brake: bindingOf('brake') }))

export const MIN_ROTATION = 900
const confirmedRotations = stored<Record<string, number>>('confirmedRotations', {})
const confirmedRotation = computed(() => confirmedRotations.value[selectedDevices.value.steering?.key ?? ''] ?? null)
const suggestedRotation = computed(() => confirmedRotation.value ?? presetFor(selectedDevices.value.steering?.key ?? '')?.rotation ?? MIN_ROTATION)

function confirmRotation(key: string, degrees: number) {
  confirmedRotations.value = { ...confirmedRotations.value, [key]: degrees }
}

const isConfigured = computed(() => confirmedRotation.value !== null && Object.values(bindings.value).every((binding) => binding !== null))

function selectionOf(slot: Slot): Selection {
  const device = selectedDevices.value[slot]
  return device && { key: device.key, selectedBy: chosenDevices.value[slot] ? 'user' : 'auto' }
}

export function deviceSetup(): DeviceSetup {
  return {
    devices: connectedPads().map(({ id, mapping, axes, buttons }) => ({ id, mapping, axes: axes.length, buttons: buttons.length })),
    steering: selectionOf('steering'),
    pedals: selectionOf('pedals'),
    bindings: bindings.value,
  }
}

const selectedPad = (pads: Gamepad[], role: Role) => pads.find((pad) => vendorProductKey(pad.id) === selectedDevices.value[SLOT_OF[role]]?.key)

function readAxis(pads: Gamepad[], role: Role) {
  const binding = bindings.value[role]
  const raw = binding && selectedPad(pads, role)?.axes[binding.axis]
  return typeof raw === 'number' ? Math.max(0, Math.min(1, (raw - binding!.from) / (binding!.to - binding!.from))) : null
}

const REASSIGN_TRAVEL = 0.5
const RELEASED_WITHIN = 0.1
type AxisTravel = { rest: number; peak: number }
const reassigning = ref<Role | null>(null)
let travels = new Map<number, AxisTravel>()

function reassign(role: Role | null) {
  travels = new Map()
  reassigning.value = role
}

function detectAxis(pad: Gamepad, role: Role): AxisBinding | null {
  for (const [axis, value] of pad.axes.entries()) {
    const travel = travels.get(axis) ?? { rest: value, peak: value }
    if (Math.abs(value - travel.rest) > Math.abs(travel.peak - travel.rest)) travel.peak = value
    travels.set(axis, travel)
    if (Math.abs(travel.peak - travel.rest) < REASSIGN_TRAVEL) continue
    const right = Math.sign(travel.peak - travel.rest)
    if (role === 'steering') return { axis, from: -right, to: right }
    if (Math.abs(value - travel.rest) <= RELEASED_WITHIN) return { axis, from: travel.rest, to: travel.peak }
  }
  return null
}

function reassignMovedAxis(pads: Gamepad[], role: Role) {
  const pad = selectedPad(pads, role)
  const binding = pad && detectAxis(pad, role)
  if (!binding) return
  const key = vendorProductKey(pad.id)
  savedBindings.value = { ...savedBindings.value, [key]: { ...savedBindings.value[key], [role]: binding } }
  reassign(null)
}

export const degreesOf = (wheel: Wheel) => (wheel.steering * wheel.rotation) / 2
export const BAR_REACH_DEGREES = MIN_ROTATION / 2
export const percentOf = (degrees: number) => 50 + Math.max(-1, Math.min(1, degrees / BAR_REACH_DEGREES)) * 50

type Inputs = Record<Role, number | null>
const inputs = shallowRef<Inputs>({ steering: null, throttle: null, brake: null })
const frameTime = ref(0)
const settingsOpen = ref(false)

const wheel = computed<Wheel | null>(() => {
  const device = selectedDevices.value.steering
  const rotation = confirmedRotation.value
  const { steering, throttle, brake } = inputs.value
  if (!device || rotation === null || steering === null || throttle === null || brake === null) return null
  return { ...device, steering: steering * 2 - 1, throttle, brake, rotation }
})

function readPadsEveryFrame() {
  const pads = connectedPads()
  if (reassigning.value) reassignMovedAxis(pads, reassigning.value)
  inputs.value = { steering: readAxis(pads, 'steering'), throttle: readAxis(pads, 'throttle'), brake: readAxis(pads, 'brake') }
  frameTime.value = performance.now()
  requestAnimationFrame(readPadsEveryFrame)
}

requestAnimationFrame(readPadsEveryFrame)

export function useWheel() {
  return { wheel, inputs, bindings, isConfigured, connectedDevices, selectedDevices, selectDevice, frameTime, settingsOpen, suggestedRotation, confirmRotation, reassigning, reassign }
}
