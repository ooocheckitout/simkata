<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Drill } from './index.ts'
import DrillResult from './DrillResult.vue'
import {
  LOCK_PASSES,
  LOCK_THRESHOLD,
  lockSideOf,
  sumOf,
  targetLockOf,
  useDrill,
  type LockSide,
} from '../../composables/useDrill.ts'
import { useWheel } from '../../composables/useWheel.ts'
import { toSeconds } from '../../composables/useRuns.ts'
import { useFfb } from '../../composables/useFfb.ts'

const props = defineProps<{ drill: Drill }>()

const { wheel } = useWheel()
const { attempt, isNewBest, reset, msSinceStart, countdownDigit } = useDrill(props.drill)

const { vibrate } = useFfb()

const BUZZ_MS = 80
const LOCK_ZONE_WIDTH_PERCENT = (1 - LOCK_THRESHOLD) * 50

const targetLock = computed(() => targetLockOf(attempt.value))
const currentLock = computed<LockSide>(() => (wheel.value ? lockSideOf(wheel.value.steering) : 0))
const markerPercent = computed(() => 50 + Math.max(-1, Math.min(1, wheel.value?.steering ?? 0)) * 50)
const progressFillPercent = computed(() => (targetLock.value === 1 ? markerPercent.value : 100 - markerPercent.value))

const eyebrow = computed(() => {
  const locksLeft = LOCK_PASSES - attempt.value.splits.length
  switch (attempt.value.phase) {
    case 'ready': return props.drill.name.toUpperCase()
    case 'countdown': return 'HOLD AT THE LOCK'
    case 'running': return `${locksLeft} ${locksLeft === 1 ? 'LOCK' : 'LOCKS'} TO GO`
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})

watch(
  () => attempt.value.phase,
  (phase) => {
    if (phase === 'running') vibrate(BUZZ_MS)
  },
)

const shouldPulseLock = (side: LockSide) => !!wheel.value && attempt.value.phase === 'ready' && currentLock.value !== side

function lockZoneClass(side: LockSide) {
  if (currentLock.value === side) return 'bg-accent/25'
  if (shouldPulseLock(side)) return 'pulse-zone'
  return 'bg-line'
}

function lockLabelClass(side: LockSide) {
  if (currentLock.value === side) return 'text-accent'
  if (shouldPulseLock(side)) return 'pulse-label'
  if (attempt.value.phase === 'running' && targetLock.value === side) return 'text-ink'
  return ''
}
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-10 py-4">
    <div class="flex h-[150px] w-full shrink-0 flex-col gap-2 text-center sm:h-[188px]">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="attempt.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">Hold at either lock</h1>
        <h1 v-else-if="attempt.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px]">
          {{ attempt.phase === 'result' ? toSeconds(sumOf(attempt.splits)) : toSeconds(msSinceStart) }}<span class="text-[32px] text-muted sm:text-[56px]"> s</span>
        </h1>
      </div>
    </div>

    <DrillResult v-if="attempt.phase === 'result'" :drill="drill" caption="Shorter is faster" @again="reset" />

    <div v-else class="flex w-full max-w-[880px] flex-col gap-3" :class="{ 'opacity-40': !wheel }">
      <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
        <div class="absolute inset-y-0 left-0" :class="lockZoneClass(-1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
        <div class="absolute inset-y-0 right-0" :class="lockZoneClass(1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
        <div
          v-if="wheel && attempt.phase === 'running'"
          class="absolute inset-0 bg-accent/18"
          :class="targetLock === 1 ? 'origin-left' : 'origin-right'"
          :style="{ transform: `scaleX(${progressFillPercent / 100})` }"
        ></div>
        <div class="absolute inset-y-3 left-1/2 w-px bg-[#3A3F47]"></div>
        <div v-if="wheel" class="absolute inset-0" :style="{ transform: `translateX(${markerPercent}%)` }">
          <div class="absolute inset-y-2 left-0 w-1.5 -translate-x-1/2 rounded-sm bg-accent"></div>
        </div>
      </div>
      <div class="flex justify-between text-[13px] text-muted">
        <span :class="lockLabelClass(-1)">Left</span>
        <span :class="lockLabelClass(1)">Right</span>
      </div>
    </div>
  </main>
</template>

<style scoped>
.pulse-zone {
  animation: pulse-zone 2.4s ease-in-out infinite;
}
.pulse-label {
  animation: pulse-label 2.4s ease-in-out infinite;
}
@keyframes pulse-zone {
  0%, 100% { background: var(--color-line); box-shadow: inset 0 0 0 0 transparent; }
  50% { background: rgb(255 122 26 / 0.45); box-shadow: inset 0 0 16px 0 rgb(255 122 26 / 0.6); }
}
@keyframes pulse-label {
  0%, 100% { color: var(--color-muted); }
  50% { color: var(--color-accent); }
}
@media (prefers-reduced-motion: reduce) {
  .pulse-zone { animation: none; background: rgb(255 122 26 / 0.3); }
  .pulse-label { animation: none; color: var(--color-accent); }
}
</style>
