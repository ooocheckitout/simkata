<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Attempt } from '../../composables/useDrill.ts'
import { ZONE_DEGREES, stepOf } from '../../composables/holdZones.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'
import { useFfb } from '../../composables/useFfb.ts'

const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const { vibrate } = useFfb()

const STEP_DONE_BUZZ_MS = 40
const zoneWidthPercent = computed(() => (ZONE_DEGREES * 200) / props.wheel.rotation)

const running = computed(() => props.attempt.phase === 'running')
const step = computed(() => (running.value ? stepOf(props.attempt) : { degrees: 0, holdMs: 1 }))
const zones = computed(() => (step.value.degrees === 0 ? [0] : [0, step.value.degrees]))
const holdFraction = computed(() =>
  props.attempt.mark === null ? 0 : Math.min(1, (props.attempt.startedAt + props.ms - props.attempt.mark) / step.value.holdMs),
)

watch(
  () => props.attempt.splits.length,
  (completedSteps) => {
    if (completedSteps) vibrate(STEP_DONE_BUZZ_MS)
  },
)

function zoneClass(zone: number) {
  if (running.value) return zone === step.value.degrees ? 'bg-accent/25' : 'bg-line/60'
  return props.attempt.startPose === 0 ? 'bg-accent/25' : 'pulse-zone'
}
</script>

<template>
  <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
    <div
      v-for="zone in zones"
      :key="zone"
      class="absolute inset-y-0 -translate-x-1/2"
      :class="zoneClass(zone)"
      :style="{ left: `${percentOf(wheel, zone)}%`, width: `${zoneWidthPercent}%` }"
    >
      <div v-if="running && zone === step.degrees" class="absolute inset-x-0 bottom-0 bg-accent" :style="{ height: `${holdFraction * 100}%` }"></div>
    </div>
    <div class="absolute inset-0" :style="{ transform: `translateX(${percentOf(wheel, degreesOf(wheel))}%)` }">
      <div class="absolute inset-y-2 left-0 w-1 -translate-x-1/2 rounded-sm bg-ink"></div>
    </div>
  </div>
  <div class="relative h-5 text-[13px] text-muted">
    <span
      v-for="zone in zones"
      :key="zone"
      class="absolute -translate-x-1/2"
      :class="{ 'text-ink': running && zone === step.degrees }"
      :style="{ left: `${percentOf(wheel, zone)}%` }"
    >{{ zone === 0 ? 'Center' : `${Math.abs(zone)}° ${zone > 0 ? 'right' : 'left'}` }}</span>
  </div>
</template>
