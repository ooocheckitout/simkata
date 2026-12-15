<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Attempt } from '../../composables/useDrill.ts'
import { ZONE_DEGREES, stepOf } from '../../composables/holdZones.ts'
import { SIDE_DEGREES } from '../../composables/sideToSide.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'
import { useFfb } from '../../composables/useFfb.ts'

const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const { vibrate } = useFfb()

const ZONE_DONE_BUZZ_MS = 40
const ZONES = [-SIDE_DEGREES, 0, SIDE_DEGREES]
const zoneWidthPercent = computed(() => (ZONE_DEGREES * 200) / props.wheel.rotation)

const target = computed(() => (props.attempt.phase === 'running' ? stepOf(props.attempt).degrees : 0))
const settleFraction = computed(() =>
  props.attempt.mark === null ? 0 : Math.min(1, (props.attempt.startedAt + props.ms - props.attempt.mark) / stepOf(props.attempt).holdMs),
)

watch(
  () => props.attempt.splits.length,
  (completedZones) => {
    if (completedZones) vibrate(ZONE_DONE_BUZZ_MS)
  },
)

function zoneClass(zone: number) {
  if (props.attempt.phase === 'running') return zone === target.value ? 'bg-accent/25' : 'bg-line/60'
  if (zone !== 0) return 'bg-line/60'
  return props.attempt.startPose === 0 ? 'bg-accent/25' : 'pulse-zone'
}
</script>

<template>
  <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
    <div
      v-for="zone in ZONES"
      :key="zone"
      class="absolute inset-y-0 -translate-x-1/2"
      :class="zoneClass(zone)"
      :style="{ left: `${percentOf(wheel, zone)}%`, width: `${zoneWidthPercent}%` }"
    >
      <div v-if="attempt.phase === 'running' && zone === target" class="absolute inset-x-0 bottom-0 bg-accent" :style="{ height: `${settleFraction * 100}%` }"></div>
    </div>
    <div class="absolute inset-0" :style="{ transform: `translateX(${percentOf(wheel, degreesOf(wheel))}%)` }">
      <div class="absolute inset-y-2 left-0 w-1 -translate-x-1/2 rounded-sm bg-ink"></div>
    </div>
  </div>
  <div class="relative h-5 text-[13px] text-muted">
    <span
      v-for="zone in ZONES"
      :key="zone"
      class="absolute -translate-x-1/2"
      :class="{ 'text-ink': attempt.phase === 'running' && zone === target }"
      :style="{ left: `${percentOf(wheel, zone)}%` }"
    >{{ zone === 0 ? 'Center' : `${SIDE_DEGREES}° ${zone > 0 ? 'right' : 'left'}` }}</span>
  </div>
</template>
