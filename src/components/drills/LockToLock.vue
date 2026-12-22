<script lang="ts">
import { computed } from 'vue'
import { COUNTDOWN_MS, split, totalTime, type Attempt, type DrillSpec } from '../../composables/useDrill.ts'
import { degreesOf, percentOf, type Wheel } from '../../composables/useWheel.ts'
import { TIME } from '../../composables/useRuns.ts'

const LOCK_THRESHOLD = 0.97
const LOCK_PASSES = 5

type LockSide = -1 | 0 | 1

function lockSideOf(steering: number): LockSide {
  if (steering <= -LOCK_THRESHOLD) return -1
  if (steering >= LOCK_THRESHOLD) return 1
  return 0
}

const targetLockOf = (attempt: Attempt) =>
  ((attempt.splits.length % 2 === 0 ? -1 : 1) * (attempt.startPose ?? 0)) as LockSide

export const lockToLock: DrillSpec = {
  id: 'lock-to-lock',
  icon: '/icons/lock-to-lock.svg',
  name: 'Lock to Lock',
  tags: ['Steering'],
  blurb: 'A spin or a tight hairpin needs the full wheel in an instant. This builds fast hands across the whole range. Swing from lock to lock.',
  prompt: 'Hold at either lock',
  hold: 'HOLD AT THE LOCK',
  progress: (attempt) => {
    const locksLeft = LOCK_PASSES - attempt.splits.length
    return `${locksLeft} ${locksLeft === 1 ? 'LOCK' : 'LOCKS'} TO GO`
  },
  rules: {
    plan: () => [],
    startPose: (wheel) => lockSideOf(wheel.steering) || null,
    countdownMs: () => COUNTDOWN_MS,
    falseStart: () => false,
    run(attempt, wheel, now) {
      return lockSideOf(wheel.steering) === targetLockOf(attempt) ? split(attempt, now, LOCK_PASSES) : attempt
    },
    score: totalTime,
  },
  scoring: TIME,
}
</script>

<script setup lang="ts">
const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const LOCK_ZONE_WIDTH_PERCENT = (1 - LOCK_THRESHOLD) * 50

const targetLock = computed(() => targetLockOf(props.attempt))
const currentLock = computed(() => lockSideOf(props.wheel.steering))
const markerPercent = computed(() => percentOf(props.wheel, degreesOf(props.wheel)))
const progressFillPercent = computed(() => (targetLock.value === 1 ? markerPercent.value : 100 - markerPercent.value))

const shouldPulseLock = (side: LockSide) => props.attempt.phase === 'ready' && currentLock.value !== side

function lockZoneClass(side: LockSide) {
  if (currentLock.value === side) return 'bg-accent/25'
  if (shouldPulseLock(side)) return 'pulse-zone'
  return 'bg-line'
}

function lockLabelClass(side: LockSide) {
  if (currentLock.value === side) return 'text-accent'
  if (shouldPulseLock(side)) return 'pulse-label'
  if (props.attempt.phase === 'running' && targetLock.value === side) return 'text-ink'
  return ''
}
</script>

<template>
  <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
    <div class="absolute inset-y-0 left-0" :class="lockZoneClass(-1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
    <div class="absolute inset-y-0 right-0" :class="lockZoneClass(1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
    <div
      v-if="attempt.phase === 'running'"
      class="absolute inset-0 bg-accent/18"
      :class="targetLock === 1 ? 'origin-left' : 'origin-right'"
      :style="{ transform: `scaleX(${progressFillPercent / 100})` }"
    ></div>
    <div class="absolute inset-y-3 left-1/2 w-px bg-[#3A3F47]"></div>
    <div class="absolute inset-0" :style="{ transform: `translateX(${markerPercent}%)` }">
      <div class="absolute inset-y-2 left-0 w-1.5 -translate-x-1/2 rounded-sm bg-accent"></div>
    </div>
  </div>
  <div class="flex justify-between text-[13px] text-muted">
    <span :class="lockLabelClass(-1)">Left</span>
    <span :class="lockLabelClass(1)">Right</span>
  </div>
</template>

<style scoped>
.pulse-label {
  animation: pulse-label 2.4s ease-in-out infinite;
}
@keyframes pulse-label {
  0%, 100% { color: var(--color-muted); }
  50% { color: var(--color-accent); }
}
@media (prefers-reduced-motion: reduce) {
  .pulse-label { animation: none; color: var(--color-accent); }
}
</style>
