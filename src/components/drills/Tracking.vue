<script lang="ts">
import { computed } from 'vue'
import { COUNTDOWN_MS, type Attempt, type DrillSpec } from '../../composables/useDrill.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'
import { POINTS } from '../../composables/useRuns.ts'

const TRACKING_MS = 20_000
const TRACKING_TOLERANCE_DEGREES = 10
const TRACKING_POINTS_PER_SECOND = 100

const trackingTargetAt = (ms: number, wheel: Wheel) => {
  const s = ms / 1000
  const degrees = 150 * Math.sin((2 * Math.PI * s) / 9) + 70 * Math.sin((2 * Math.PI * s) / 4.3) + 27 * Math.sin((2 * Math.PI * s) / 2.1)
  const reach = wheel.rotation / 2 - 2 * TRACKING_TOLERANCE_DEGREES
  return Math.max(-reach, Math.min(reach, degrees))
}

const isOnTrack = (wheel: Wheel, ms: number) => Math.abs(degreesOf(wheel) - trackingTargetAt(ms, wheel)) <= TRACKING_TOLERANCE_DEGREES

export const tracking: DrillSpec = {
  id: 'tracking',
  icon: '/icons/tracking.svg',
  name: 'Tracking',
  tags: ['Steering'],
  blurb: 'Through a long, fast corner, the car needs a steady wheel. This teaches small, smooth corrections. Keep the wheel inside the moving band.',
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (_, ms) => `${((TRACKING_MS - Math.min(ms, TRACKING_MS)) / 1000).toFixed(1)} S LEFT`,
  rules: {
    plan: () => [],
    startPose: (wheel) => (isOnTrack(wheel, 0) ? 0 : null),
    countdownMs: () => COUNTDOWN_MS,
    falseStart: () => false,
    run(attempt, wheel, now) {
      const elapsed = Math.min(now - attempt.startedAt, TRACKING_MS)
      const frameMs = attempt.startedAt + elapsed - (attempt.mark ?? attempt.startedAt)
      const onTrackMs = (attempt.splits[0] ?? 0) + (isOnTrack(wheel, elapsed) ? frameMs : 0)
      return { ...attempt, splits: [onTrackMs], mark: now, phase: elapsed === TRACKING_MS ? 'result' : 'running' }
    },
    score: (attempt) => Math.round(((attempt.splits[0] ?? 0) * TRACKING_POINTS_PER_SECOND) / 1000),
  },
  scoring: POINTS,
}
</script>

<script setup lang="ts">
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
