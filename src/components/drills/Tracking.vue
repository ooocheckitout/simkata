<script setup lang="ts">
import { computed } from 'vue'
import type { Attempt } from '../../composables/useDrill.ts'
import { TRACKING_MS, TRACKING_TOLERANCE_DEGREES, isOnTrack, trackingTargetAt } from '../../composables/tracking.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'

const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const LOOK_AHEAD_MS = 2000
const LOOK_AHEAD_STEPS = 40
const bandWidthPercent = computed(() => (TRACKING_TOLERANCE_DEGREES * 200) / props.wheel.rotation)
const bandPercentAt = (ms: number) => percentOf(props.wheel, trackingTargetAt(ms, props.wheel))

const running = computed(() => props.attempt.phase === 'running')
const trackMs = computed(() => (running.value ? Math.min(props.ms, TRACKING_MS) : 0))

function bandClass() {
  if (running.value) return isOnTrack(props.wheel, trackMs.value) ? 'bg-accent' : 'bg-accent/25'
  return props.attempt.startPose === 0 ? 'bg-accent/25' : 'pulse-zone'
}

const roadPath = computed(() => {
  const points: string[] = []
  for (let step = 0; step <= LOOK_AHEAD_STEPS; step++) {
    const ms = trackMs.value + (step / LOOK_AHEAD_STEPS) * LOOK_AHEAD_MS
    if (ms > TRACKING_MS) break
    points.push(`${bandPercentAt(ms).toFixed(2)} ${(100 - (step / LOOK_AHEAD_STEPS) * 100).toFixed(2)}`)
  }
  return `M${points.join(' L')}`
})
</script>

<template>
  <svg class="h-28 w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path :d="roadPath" fill="none" stroke="var(--color-line)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" />
  </svg>
  <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
    <div class="absolute inset-y-0 -translate-x-1/2" :class="bandClass()" :style="{ left: `${bandPercentAt(trackMs)}%`, width: `${bandWidthPercent}%` }"></div>
    <div class="absolute inset-0" :style="{ transform: `translateX(${percentOf(wheel, degreesOf(wheel))}%)` }">
      <div class="absolute inset-y-2 left-0 w-1 -translate-x-1/2 rounded-sm bg-ink"></div>
    </div>
  </div>
  <div class="flex justify-between text-[13px] text-muted">
    <span>Left</span>
    <span>Keep the marker inside the band</span>
    <span>Right</span>
  </div>
</template>
