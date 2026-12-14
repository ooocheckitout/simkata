<script setup lang="ts">
import { computed } from 'vue'
import {
  COUNTDOWN_MS,
  LOCK_ZONE_WIDTH_PERCENT,
  lockSideOf,
  steeringToBarPercent,
  useDrill,
  type DrillDefinition,
  type LockSide,
} from '../../composables/useDrill.ts'
import { useWheel } from '../../composables/useWheel.ts'
import { toSeconds } from '../../composables/useRuns.ts'

const props = defineProps<{ definition: DrillDefinition }>()

const { wheel, steering, frameTime } = useWheel()
const { drill, lastTenRuns, isNewBest, reset } = useDrill(props.definition)

const clockTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const slowestRecentMs = computed(() => Math.max(...lastTenRuns.value.map((run) => run.ms)))
const markerPercent = computed(() => steeringToBarPercent(steering.value))
const countdownDigit = computed(() => Math.ceil((COUNTDOWN_MS - (frameTime.value - drill.value.phaseStartedAt)) / 1000))
const elapsedSeconds = computed(() => toSeconds(Math.max(0, frameTime.value - drill.value.phaseStartedAt)))
const locksLeft = computed(() => drill.value.passes - drill.value.splits.length)
const currentLockSide = computed<LockSide>(() => (wheel.value ? lockSideOf(steering.value) : 0))

const eyebrow = computed(() => {
  switch (drill.value.phase) {
    case 'ready': return props.definition.name.toUpperCase()
    case 'countdown': return 'HOLD AT THE LOCK'
    case 'running': return `${locksLeft.value} ${locksLeft.value === 1 ? 'LOCK' : 'LOCKS'} TO GO`
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})

const isHeldAt = (side: LockSide) => currentLockSide.value === side
const shouldPulseLock = (side: LockSide) => !!wheel.value && drill.value.phase === 'ready' && !isHeldAt(side)
const isTarget = (side: LockSide) => drill.value.phase === 'running' && drill.value.targetSide === side

function lockZoneClass(side: LockSide) {
  if (isHeldAt(side)) return 'bg-accent/25'
  if (shouldPulseLock(side)) return 'pulse-zone'
  return 'bg-line'
}

function lockLabelClass(side: LockSide) {
  if (isHeldAt(side)) return 'text-accent'
  if (shouldPulseLock(side)) return 'pulse-label'
  if (isTarget(side)) return 'text-ink'
  return ''
}

const progressFillPercent = computed(() => (drill.value.targetSide === 1 ? markerPercent.value : 100 - markerPercent.value))
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-10 py-4">
    <div class="flex h-[150px] w-full shrink-0 flex-col gap-2 text-center sm:h-[188px]">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="drill.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">Hold at either lock</h1>
        <h1 v-else-if="drill.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px]">
          {{ drill.phase === 'result' ? toSeconds(drill.totalMs) : elapsedSeconds }}<span class="text-[32px] text-muted sm:text-[56px]"> s</span>
        </h1>
      </div>
    </div>

    <div v-if="drill.phase === 'result'" class="flex w-full max-w-[880px] flex-col gap-6">
      <div class="flex flex-wrap justify-center gap-3">
        <button type="button" class="min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]" @click="reset">
          Run again
        </button>
        <RouterLink to="/" class="flex min-h-12 items-center rounded-[10px] border border-line px-6 hover:border-ink">All drills</RouterLink>
      </div>
      <section class="grid gap-6 rounded-2xl border border-line bg-panel p-6 sm:grid-cols-2">
        <div class="flex flex-col gap-4">
          <div class="flex items-baseline justify-between">
            <h2 class="font-display text-xl font-semibold">{{ lastTenRuns.length > 1 ? `Last ${lastTenRuns.length} runs` : 'Last run' }}</h2>
            <span class="text-[13px] text-muted">Shorter is faster</span>
          </div>
          <div class="flex h-32 items-end gap-2" role="img" :aria-label="`Last ${lastTenRuns.length} run times in seconds: ${lastTenRuns.map((run) => toSeconds(run.ms)).join(', ')}`">
            <div
              v-for="(run, index) in lastTenRuns"
              :key="run.at"
              class="flex-1 rounded"
              :class="index === lastTenRuns.length - 1 ? 'bg-accent' : 'bg-line'"
              :style="{ height: `${(run.ms / slowestRecentMs) * 100}%` }"
            ></div>
          </div>
        </div>
        <ol class="flex flex-col text-[15px]">
          <li v-for="(run, index) in lastTenRuns.slice(-4).reverse()" :key="run.at" class="flex justify-between border-[#23272D] py-2.5 not-last:border-b">
            <span :class="index === 0 ? '' : 'text-soft'">{{ index === 0 ? 'Just now' : clockTime(run.at) }}</span>
            <span class="font-mono" :class="index === 0 ? 'text-accent' : ''">{{ toSeconds(run.ms) }} s</span>
          </li>
        </ol>
      </section>
    </div>

    <div v-else class="flex w-full max-w-[880px] flex-col gap-3" :class="{ 'opacity-40': !wheel }">
      <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
        <div class="absolute inset-y-0 left-0" :class="lockZoneClass(-1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
        <div class="absolute inset-y-0 right-0" :class="lockZoneClass(1)" :style="{ width: `${LOCK_ZONE_WIDTH_PERCENT}%` }"></div>
        <div
          v-if="wheel && drill.phase === 'running'"
          class="absolute inset-0 bg-accent/18"
          :class="drill.targetSide === 1 ? 'origin-left' : 'origin-right'"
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
