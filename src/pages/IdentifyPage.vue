<script setup lang="ts">
import { ref, watch } from 'vue'
import { connectedPads, presetFor, useWheel, vendorProductKey, type Role } from '../composables/useWheel.ts'
import { hid, WHEEL_FILTERS, type HidCollection, type HidDevice, type HidReport } from '../composables/useFfb.ts'

function axisRoles(key: string): Record<number, string> {
  const { steering, pedals } = selectedDevices.value
  const roles: Role[] = [...(steering?.key === key ? ['steering' as const] : []), ...(pedals?.key === key ? ['throttle' as const, 'brake' as const] : [])]
  return Object.fromEntries(roles.flatMap((role) => (bindings.value[role] ? [[bindings.value[role].axis, role]] : [])))
}

function readPad(pad: Gamepad) {
  const key = vendorProductKey(pad.id)
  return {
    index: pad.index,
    id: pad.id,
    key,
    preset: presetFor(key)?.name,
    roles: axisRoles(key),
    mapping: pad.mapping,
    connected: pad.connected,
    timestamp: pad.timestamp,
    axes: [...pad.axes],
    buttons: pad.buttons.map((button) => ({ pressed: button.pressed, touched: button.touched, value: button.value })),
  }
}

const hex = (value: number, digits: number) => value.toString(16).padStart(digits, '0')

function readBits(data: DataView, offset: number, size: number, signed: boolean) {
  let raw = 0
  for (let bit = 0; bit < size; bit++) {
    const position = offset + bit
    if ((data.getUint8(position >> 3) >> (position & 7)) & 1) raw += 2 ** bit
  }
  return signed && raw >= 2 ** (size - 1) ? raw - 2 ** size : raw
}

type HidSource = { device: HidDevice; latest: Map<number, DataView> }
const hidSources: HidSource[] = []

async function addHidSources(devices: HidDevice[]) {
  for (const device of devices) {
    if (hidSources.some((source) => source.device === device)) continue
    if (!device.opened) await device.open()
    const latest = new Map<number, DataView>()
    device.addEventListener('inputreport', ({ reportId, data }) => latest.set(reportId, data))
    hidSources.push({ device, latest })
  }
}

const inputReportsOf = (collections: HidCollection[]): HidReport[] =>
  collections.flatMap((collection) => [...(collection.inputReports ?? []), ...inputReportsOf(collection.children ?? [])])

function readReport(report: HidReport, data: DataView | undefined) {
  const axes: { usage: number; value: number; min: number; max: number }[] = []
  const buttons: { usage: number; pressed: boolean }[] = []
  let offset = 0
  for (const item of report.items) {
    const start = offset
    offset += item.reportSize * item.reportCount
    if (item.isConstant) continue
    for (let index = 0; index < item.reportCount; index++) {
      const usage = item.isRange ? item.usageMinimum! + index : item.usages![Math.min(index, item.usages!.length - 1)]
      const value = data ? readBits(data, start + index * item.reportSize, item.reportSize, item.logicalMinimum < 0) : item.logicalMinimum
      if (item.reportSize === 1) buttons.push({ usage, pressed: value === 1 })
      else axes.push({ usage, value, min: item.logicalMinimum, max: item.logicalMaximum })
    }
  }
  return { reportId: report.reportId, axes, buttons }
}

function readHid({ device, latest }: HidSource) {
  return {
    name: device.productName,
    key: `${hex(device.vendorId, 4)}:${hex(device.productId, 4)}`,
    reports: inputReportsOf(device.collections).map((report) => readReport(report, latest.get(report.reportId))),
  }
}

const USAGE_NAMES: Record<number, string> = {
  0x010030: 'X',
  0x010031: 'Y',
  0x010032: 'Z',
  0x010033: 'Rx',
  0x010034: 'Ry',
  0x010035: 'Rz',
  0x010036: 'Slider',
  0x010037: 'Dial',
  0x010038: 'Wheel',
  0x010039: 'Hat switch',
  0x0200bb: 'Throttle',
  0x0200c4: 'Accelerator',
  0x0200c5: 'Brake',
  0x0200c6: 'Clutch',
  0x0200c8: 'Steering',
}
const usageLabel = (usage: number) => USAGE_NAMES[usage] ?? `usage 0x${hex(usage >>> 16, 4)}:${hex(usage & 0xffff, 4)}`
const rangePercent = (value: number, min: number, max: number) => Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100)

const connectHid = async () => addHidSources(await hid!.requestDevice({ filters: WHEEL_FILTERS }))
hid?.getDevices().then(addHidSources)

const { bindings, selectedDevices, frameTime } = useWheel()
const pads = ref<ReturnType<typeof readPad>[]>([])
const hidDevices = ref<ReturnType<typeof readHid>[]>([])
watch(frameTime, () => {
  pads.value = connectedPads().map(readPad)
  hidDevices.value = hidSources.map(readHid)
})

const axisPercent = (axis: number) => Math.min(Math.max((axis + 1) * 50, 0), 100)
</script>

<template>
  <main class="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-6 px-10 pt-6 pb-16">
    <h1 class="font-display text-[32px] font-semibold tracking-tight">Identify wheel</h1>
    <div class="flex flex-col gap-1">
      <h2 class="font-display text-2xl font-semibold tracking-tight">Gamepad API</h2>
      <p class="font-mono text-[13px] text-muted">navigator.getGamepads() · unnamed axes in HID usage order · drills read steering, throttle and brake from here</p>
    </div>
    <p v-if="!pads.length" class="text-soft">No controllers detected. Plug in the wheel and press a button or turn it.</p>
    <section v-for="pad in pads" :key="pad.index" class="flex flex-col gap-4 rounded-xl border border-line bg-panel p-6" :aria-label="`Controller ${pad.index}`">
      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-3">
          <span
            class="rounded-full border px-3 py-1 font-mono text-xs"
            :class="pad.preset ? 'border-accent text-accent' : 'border-line text-muted'"
          >{{ pad.preset ? 'PRESET' : 'NO PRESET' }}</span>
          <span class="font-mono text-sm text-accent">{{ pad.key }}<template v-if="pad.preset"> · {{ pad.preset }}</template></span>
        </div>
        <div class="font-mono text-[13px] break-all text-muted">id {{ pad.id }}</div>
        <div class="font-mono text-[13px] text-muted">mapping "{{ pad.mapping }}" · connected {{ pad.connected }} · timestamp {{ pad.timestamp.toFixed(1) }}</div>
      </div>
      <ul class="flex flex-col gap-2" aria-label="Axes">
        <li v-for="(axis, axisIndex) in pad.axes" :key="axisIndex" class="grid grid-cols-[160px_1fr_72px] items-center gap-4 font-mono text-[13px]">
          <span :class="pad.roles[axisIndex] ? 'text-accent' : 'text-muted'">axis {{ axisIndex }}<template v-if="pad.roles[axisIndex]"> · {{ pad.roles[axisIndex] }}</template></span>
          <span class="relative h-2 rounded-full bg-[#111316]">
            <span class="absolute inset-y-0 left-1/2 w-px bg-line"></span>
            <span class="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-accent" :style="{ left: `${axisPercent(axis)}%` }"></span>
          </span>
          <span class="text-right">{{ axis.toFixed(3) }}</span>
        </li>
      </ul>
      <ul class="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2" aria-label="Buttons">
        <li
          v-for="(button, buttonIndex) in pad.buttons"
          :key="buttonIndex"
          class="flex flex-col items-center rounded-lg border py-2 font-mono text-[13px]"
          :class="button.pressed ? 'border-accent bg-accent/15 text-accent' : 'border-line text-muted'"
          :aria-label="`button ${buttonIndex}${button.pressed ? ', pressed' : ''}`"
        >
          <span>{{ buttonIndex }}</span>
          <span class="text-[11px]">{{ button.value.toFixed(2) }}<template v-if="button.touched"> t</template></span>
        </li>
      </ul>
    </section>

    <div class="flex items-center justify-between gap-4">
      <div class="flex flex-col gap-1">
        <h2 class="font-display text-2xl font-semibold tracking-tight">WebHID</h2>
        <p class="font-mono text-[13px] text-muted">navigator.hid · input reports labeled by standard HID usage name, or page:id when unnamed · raw values within the descriptor's range · display only, the app uses WebHID for force feedback</p>
      </div>
      <button v-if="hid" type="button" class="shrink-0 cursor-pointer rounded-full border border-line px-3.5 py-2 hover:text-accent" @click="connectHid">Connect HID device</button>
    </div>
    <p v-if="!hid" class="text-soft">WebHID is not available in this browser.</p>
    <p v-else-if="!hidDevices.length" class="text-soft">No HID devices granted. Connect the wheel and pedals.</p>
    <section v-for="device in hidDevices" :key="device.key + device.name" class="flex flex-col gap-4 rounded-xl border border-line bg-panel p-6" :aria-label="`HID ${device.name}`">
      <span class="font-mono text-sm text-accent">{{ device.key }} · {{ device.name }}</span>
      <div v-for="report in device.reports" :key="report.reportId" class="flex flex-col gap-3">
        <span class="font-mono text-xs text-muted">report {{ report.reportId }}</span>
        <ul v-if="report.axes.length" class="flex flex-col gap-2" aria-label="Values">
          <li v-for="(axis, axisIndex) in report.axes" :key="axisIndex" class="grid grid-cols-[160px_1fr_200px] items-center gap-4 font-mono text-[13px]">
            <span class="text-muted">{{ usageLabel(axis.usage) }}</span>
            <span class="relative h-2 rounded-full bg-[#111316]">
              <span class="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-accent" :style="{ left: `${rangePercent(axis.value, axis.min, axis.max)}%` }"></span>
            </span>
            <span class="text-right">{{ axis.value }} <span class="text-muted">{{ axis.min }}..{{ axis.max }}</span></span>
          </li>
        </ul>
        <ul v-if="report.buttons.length" class="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2" aria-label="Buttons">
          <li
            v-for="button in report.buttons"
            :key="button.usage"
            class="flex flex-col items-center rounded-lg border py-2 font-mono text-[13px]"
            :class="button.pressed ? 'border-accent bg-accent/15 text-accent' : 'border-line text-muted'"
          >{{ button.usage & 0xffff }}</li>
        </ul>
      </div>
    </section>
  </main>
</template>
