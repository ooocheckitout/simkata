import { ref } from 'vue'

interface HidReportItem {
  usages?: number[]
  usageMinimum?: number
  usageMaximum?: number
  reportSize: number
  reportCount: number
  logicalMinimum: number
  logicalMaximum: number
  isArray: boolean
  isRange: boolean
  isConstant: boolean
}

export interface HidReport {
  reportId: number
  items: HidReportItem[]
}

export interface HidCollection {
  inputReports?: HidReport[]
  outputReports?: HidReport[]
  featureReports?: HidReport[]
  children?: HidCollection[]
}

export interface HidDevice {
  productName: string
  vendorId: number
  productId: number
  opened: boolean
  collections: HidCollection[]
  open(): Promise<void>
  sendReport(reportId: number, data: BufferSource): Promise<void>
  sendFeatureReport(reportId: number, data: BufferSource): Promise<void>
  receiveFeatureReport(reportId: number): Promise<DataView>
  addEventListener(type: 'inputreport', listener: (event: { reportId: number; data: DataView }) => void): void
}

interface Hid {
  getDevices(): Promise<HidDevice[]>
  requestDevice(options: { filters: { usagePage: number; usage: number }[] }): Promise<HidDevice[]>
}

interface Field {
  offset: number
  size: number
  min: number
  max: number
  choices?: number[]
}

export interface ReportLayout {
  reportId: number
  byteLength: number
  fields: Map<number, Field>
}

const pidUsage = (id: number) => 0x0f0000 | id

export const USAGE = {
  EFFECT_BLOCK_INDEX: pidUsage(0x22),
  ET_CONSTANT_FORCE: pidUsage(0x26),
  DURATION: pidUsage(0x50),
  GAIN: pidUsage(0x52),
  DIRECTION_ENABLE: pidUsage(0x56),
  DIRECTION: 0x0a0001,
  MAGNITUDE: pidUsage(0x70),
  OP_EFFECT_START: pidUsage(0x79),
  OP_EFFECT_STOP: pidUsage(0x7b),
  LOOP_COUNT: pidUsage(0x7c),
  DEVICE_GAIN: pidUsage(0x7e),
  BLOCK_LOAD_SUCCESS: pidUsage(0x8c),
  DC_ENABLE_ACTUATORS: pidUsage(0x97),
  DC_DISABLE_ACTUATORS: pidUsage(0x98),
  DC_STOP_ALL_EFFECTS: pidUsage(0x99),
  DC_DEVICE_RESET: pidUsage(0x9a),
}

const RESET_SETTLE_MS = 60
const VIBRATION_HALF_PERIOD_MS = 10
const VIBRATION_STRENGTH = 0.2
const INFINITE_DURATION = 0xffff
const LOOP_FOREVER = 255
export const WHEEL_FILTERS = [
  { usagePage: 0x01, usage: 0x04 }, // Joystick: most wheels
  { usagePage: 0x01, usage: 0x05 }, // Gamepad: some wheels and controllers
]

function usagesOf(item: HidReportItem) {
  if (item.usages?.length) return item.usages
  if (item.usageMinimum === undefined || item.usageMaximum === undefined) return []
  return Array.from({ length: item.usageMaximum - item.usageMinimum + 1 }, (_, index) => item.usageMinimum! + index)
}

export function layoutOf(report: HidReport): ReportLayout {
  const fields = new Map<number, Field>()
  let offset = 0
  for (const item of report.items) {
    const field = { size: item.reportSize, min: item.logicalMinimum, max: item.logicalMaximum }
    if (item.isArray) {
      const choices = [...usagesOf(item)].sort((a, b) => a - b)
      for (const usage of choices) fields.set(usage, { ...field, offset, choices })
    } else {
      usagesOf(item)
        .slice(0, item.reportCount)
        .forEach((usage, index) => fields.has(usage) || fields.set(usage, { ...field, offset: offset + index * item.reportSize }))
    }
    offset += item.reportSize * item.reportCount
  }
  return { reportId: report.reportId, byteLength: Math.ceil(offset / 8), fields }
}

// Never send a hand-sized buffer: Chrome pads short output reports but sends feature reports as given,
// and a short report bluescreens Windows through MOZA's driver (MOZAWindowsDriver.sys, 0x10D WDF_VIOLATION).
export function buildReport(layout: ReportLayout, values: [usage: number, value: number][]) {
  const data = new Uint8Array(layout.byteLength)
  for (const [usage, value] of values) {
    const field = layout.fields.get(usage)
    if (!field) continue
    const raw = field.choices ? field.min + field.choices.indexOf(usage) : value
    for (let bit = 0; bit < field.size; bit++) {
      const position = field.offset + bit
      if ((raw >> bit) & 1) data[position >> 3] |= 1 << (position & 7)
    }
  }
  return data
}

const layoutsOf = (collections: HidCollection[], kind: 'outputReports' | 'featureReports'): ReportLayout[] =>
  collections.flatMap((collection) => [...(collection[kind] ?? []).map(layoutOf), ...layoutsOf(collection.children ?? [], kind)])

export function pidReportsOf(collections: HidCollection[]) {
  const outputs = layoutsOf(collections, 'outputReports')
  const features = layoutsOf(collections, 'featureReports')
  const carrying = (usage: number, fieldCount?: number) => (layout: ReportLayout) =>
    layout.fields.has(usage) && (fieldCount === undefined || layout.fields.size === fieldCount)

  const deviceControl = outputs.find(carrying(USAGE.DC_ENABLE_ACTUATORS))
  const deviceGain = outputs.find(carrying(USAGE.DEVICE_GAIN))
  const setEffect = outputs.find(carrying(USAGE.DURATION))
  const setConstantForce = outputs.find(carrying(USAGE.MAGNITUDE, 2))
  const effectOperation = outputs.find(carrying(USAGE.OP_EFFECT_START))
  const blockFree = outputs.find(carrying(USAGE.EFFECT_BLOCK_INDEX, 1))
  const createNewEffect = features.find(carrying(USAGE.ET_CONSTANT_FORCE))
  const blockLoad = features.find(carrying(USAGE.BLOCK_LOAD_SUCCESS))

  if (!deviceControl || !setEffect || !setConstantForce || !effectOperation || !createNewEffect || !blockLoad) return null
  return { deviceControl, deviceGain, setEffect, setConstantForce, effectOperation, blockFree, createNewEffect, blockLoad }
}

type PidReports = NonNullable<ReturnType<typeof pidReportsOf>>

export const hid = (navigator as Navigator & { hid?: Hid }).hid
export const supported = !!hid
const ready = ref(false)
let device: HidDevice | null = null
let reports: PidReports | null = null
let effectBlock = 1
let queue: Promise<unknown> = Promise.resolve()
let askedForDevice = false

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const enqueue = (job: () => Promise<unknown>) =>
  (queue = queue.then(job).catch((error) => console.warn('Force feedback failed:', error)))

async function send(layout: ReportLayout | undefined, values: [number, number][]) {
  if (layout) await device!.sendReport(layout.reportId, buildReport(layout, values))
}

const deviceControl = (usage: number) => send(reports!.deviceControl, [[usage, 1]])

const sendForce = (magnitude: number) =>
  send(reports!.setConstantForce, [[USAGE.EFFECT_BLOCK_INDEX, effectBlock], [USAGE.MAGNITUDE, magnitude]])

async function loadEffectBlock(pid: PidReports) {
  const response = new Uint8Array((await device!.receiveFeatureReport(pid.blockLoad.reportId)).buffer)
  const data = response.length > pid.blockLoad.byteLength ? response.subarray(1) : response
  const byteOf = (usage: number) => data[pid.blockLoad.fields.get(usage)!.offset >> 3]
  const status = pid.blockLoad.fields.get(USAGE.BLOCK_LOAD_SUCCESS)!
  if (byteOf(USAGE.BLOCK_LOAD_SUCCESS) !== status.min + status.choices!.indexOf(USAGE.BLOCK_LOAD_SUCCESS)) {
    throw new Error('wheel refused the effect')
  }
  return byteOf(USAGE.EFFECT_BLOCK_INDEX)
}

async function start(target: HidDevice, pid: PidReports) {
  if (!target.opened) await target.open()
  device = target
  reports = pid

  await deviceControl(USAGE.DC_DEVICE_RESET)
  await sleep(RESET_SETTLE_MS)
  await deviceControl(USAGE.DC_STOP_ALL_EFFECTS)
  await deviceControl(USAGE.DC_ENABLE_ACTUATORS)
  await send(pid.deviceGain, [[USAGE.DEVICE_GAIN, pid.deviceGain?.fields.get(USAGE.DEVICE_GAIN)!.max ?? 0]])

  await target.sendFeatureReport(pid.createNewEffect.reportId, buildReport(pid.createNewEffect, [[USAGE.ET_CONSTANT_FORCE, 1]]))
  effectBlock = await loadEffectBlock(pid)

  const direction = pid.setEffect.fields.get(USAGE.DIRECTION)
  await send(pid.setEffect, [
    [USAGE.EFFECT_BLOCK_INDEX, effectBlock],
    [USAGE.ET_CONSTANT_FORCE, 1],
    [USAGE.DURATION, INFINITE_DURATION],
    [USAGE.GAIN, pid.setEffect.fields.get(USAGE.GAIN)?.max ?? 0],
    [USAGE.DIRECTION_ENABLE, 1],
    [USAGE.DIRECTION, direction ? Math.round(direction.min + (direction.max - direction.min) / 4) : 0],
  ])
  await sendForce(0)
  await send(pid.effectOperation, [[USAGE.EFFECT_BLOCK_INDEX, effectBlock], [USAGE.OP_EFFECT_START, 1], [USAGE.LOOP_COUNT, LOOP_FOREVER]])
  ready.value = true
}

async function stop() {
  if (!ready.value || !reports) return
  ready.value = false
  await sendForce(0)
  await send(reports.effectOperation, [[USAGE.EFFECT_BLOCK_INDEX, effectBlock], [USAGE.OP_EFFECT_STOP, 1]])
  await send(reports.blockFree, [[USAGE.EFFECT_BLOCK_INDEX, effectBlock]])
  await deviceControl(USAGE.DC_STOP_ALL_EFFECTS)
  await deviceControl(USAGE.DC_DISABLE_ACTUATORS)
}

function attach(devices: HidDevice[]) {
  if (device) return
  for (const candidate of devices) {
    const pid = pidReportsOf(candidate.collections)
    if (!pid) continue
    enqueue(() =>
      start(candidate, pid).catch((error) => {
        device = null
        throw error
      }),
    )
    return
  }
}

if (hid) {
  hid.getDevices().then(attach)
  addEventListener('pagehide', () => enqueue(stop))
}

export function useFfb() {
  async function enable() {
    if (device || askedForDevice) return queue
    askedForDevice = true
    attach((await hid?.requestDevice({ filters: WHEEL_FILTERS }).catch(() => [])) ?? [])
    return queue
  }

  function setForce(strength: number) {
    const magnitude = reports?.setConstantForce.fields.get(USAGE.MAGNITUDE)
    if (!ready.value || !magnitude) return
    const pidMagnitude = -Math.max(-1, Math.min(1, strength))
    enqueue(() => sendForce(Math.round(pidMagnitude < 0 ? -pidMagnitude * magnitude.min : pidMagnitude * magnitude.max)))
  }

  function vibrate(durationMs: number) {
    if (!ready.value) return
    for (let elapsed = 0, sign = 1; elapsed < durationMs; elapsed += VIBRATION_HALF_PERIOD_MS, sign = -sign) {
      setTimeout(() => setForce(sign * VIBRATION_STRENGTH), elapsed)
    }
    setTimeout(() => setForce(0), durationMs)
  }

  return { supported, ready, enable, setForce, vibrate, disconnect: () => enqueue(stop) }
}
