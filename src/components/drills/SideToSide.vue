<script lang="ts">
import { computed, watch } from 'vue'
import { COUNTDOWN_MS, totalTime, type Attempt, type DrillSpec } from '../../composables/useDrill.ts'
import { ZONE_DEGREES, holdSteps, isCentered, settleAt, stepOf, stepsLeft } from '../../composables/holdZones.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'
import { useFfb } from '../../composables/useFfb.ts'
import { TIME } from '../../composables/useRuns.ts'

const SIDE_DEGREES = 360
const SIDE_SWINGS = 5

const targetName = (degrees: number) => (degrees === 0 ? 'CENTER' : degrees > 0 ? 'RIGHT TURN' : 'LEFT TURN')

export const sideToSide: DrillSpec = {
  id: 'side-to-side',
  icon: '/icons/side-to-side.svg',
  name: 'Side to Side',
  tags: ['Steering'],
  blurb: 'Out of a chicane, the wheels must be straight again without looking at your hands. This teaches you to feel where center is. Turn fully one side, back to center, then fully the opposite side.',
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (attempt) => `${targetName(stepOf(attempt).degrees)} · ${stepsLeft(attempt)} TO GO`,
  rules: {
    plan: () => Array.from({ length: SIDE_SWINGS }, (_, swing) => [settleAt(swing % 2 ? -SIDE_DEGREES : SIDE_DEGREES), settleAt(0)]).flat(),
    startPose: (wheel) => (isCentered(wheel) ? 0 : null),
    countdownMs: () => COUNTDOWN_MS,
    falseStart: () => false,
    run: holdSteps,
    score: totalTime,
  },
  scoring: TIME,
}
</script>

<script setup lang="ts">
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
      class="absolute -translate-x-1/2 whitespace-nowrap"
      :class="{ 'text-ink': attempt.phase === 'running' && zone === target }"
      :style="{ left: `${percentOf(wheel, zone)}%` }"
    >{{ zone === 0 ? 'Center' : `${SIDE_DEGREES}° ${zone > 0 ? 'right' : 'left'}` }}</span>
  </div>
</template>
