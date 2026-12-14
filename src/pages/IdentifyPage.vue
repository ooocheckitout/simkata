<script setup lang="ts">
import { ref, watch } from 'vue'
import { connectedPads, supportedWheelFor, useWheel, vendorProductKey } from '../composables/useWheel.ts'

function readPad(pad: Gamepad) {
  const key = vendorProductKey(pad.id)
  return {
    index: pad.index,
    id: pad.id,
    key,
    supportedAs: supportedWheelFor(key)?.name,
    axes: [...pad.axes],
    buttons: pad.buttons.map((button) => ({ pressed: button.pressed, value: button.value })),
  }
}

const { frameTime } = useWheel()
const pads = ref<ReturnType<typeof readPad>[]>([])
watch(frameTime, () => (pads.value = connectedPads().map(readPad)))

const axisPercent = (axis: number) => Math.min(Math.max((axis + 1) * 50, 0), 100)
</script>

<template>
  <main class="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-6 px-10 pt-6 pb-16">
    <h1 class="font-display text-[32px] font-semibold tracking-tight">Identify wheel</h1>
    <p v-if="!pads.length" class="text-soft">No controllers detected. Plug in the wheel and press a button or turn it.</p>
    <section v-for="pad in pads" :key="pad.index" class="flex flex-col gap-4 rounded-xl border border-line bg-panel p-6" :aria-label="`Controller ${pad.index}`">
      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-3">
          <span
            class="rounded-full border px-3 py-1 font-mono text-xs"
            :class="pad.supportedAs ? 'border-accent text-accent' : 'border-line text-muted'"
          >{{ pad.supportedAs ? 'SUPPORTED' : 'NOT SUPPORTED' }}</span>
          <span class="font-mono text-sm text-accent">{{ pad.key }}<template v-if="pad.supportedAs"> · {{ pad.supportedAs }}</template></span>
        </div>
        <div class="font-mono text-[13px] break-all text-muted">{{ pad.id }}</div>
      </div>
      <ul class="flex flex-col gap-2" aria-label="Axes">
        <li v-for="(axis, axisIndex) in pad.axes" :key="axisIndex" class="grid grid-cols-[64px_1fr_72px] items-center gap-4 font-mono text-[13px]">
          <span class="text-muted">axis {{ axisIndex }}</span>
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
          <span v-if="button.value > 0 && button.value < 1" class="text-[11px]">{{ button.value.toFixed(2) }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>
