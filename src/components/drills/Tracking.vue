<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Drill } from './index.ts'
import DrillResult from './DrillResult.vue'
import { TRACKING, TRACKING_MS, TRACKING_TOLERANCE_DEGREES, isOnTrack, trackingTargetAt, useDrill } from '../../composables/useDrill.ts'
import { useWheel } from '../../composables/useWheel.ts'
import { useFfb } from '../../composables/useFfb.ts'

const props = defineProps<{ drill: Drill }>()

const { wheel } = useWheel()
const { attempt, isNewBest, reset, msSinceStart, countdownDigit } = useDrill(props.drill)
const { vibrate } = useFfb()

const BUZZ_MS = 80
const LOOK_AHEAD_MS = 2000
const LOOK_AHEAD_STEPS = 40
const halfRotation = computed(() => (wheel.value?.rotation ?? 900) / 2)
const percentOf = (degrees: number) => 50 + Math.max(-1, Math.min(1, degrees / halfRotation.value)) * 50
const bandWidthPercent = computed(() => (TRACKING_TOLERANCE_DEGREES / halfRotation.value) * 100)
const targetAt = (ms: number) => (wheel.value ? trackingTargetAt(ms, wheel.value) : 0)

const running = computed(() => attempt.value.phase === 'running')
const trackMs = computed(() => (running.value ? Math.min(msSinceStart.value, TRACKING_MS) : 0))
const points = computed(() => TRACKING.score(attempt.value))
const secondsLeft = computed(() => ((TRACKING_MS - trackMs.value) / 1000).toFixed(1))
const onTrack = computed(() => !!wheel.value && isOnTrack(wheel.value, trackMs.value))
const markerPercent = computed(() => 50 + Math.max(-1, Math.min(1, wheel.value?.steering ?? 0)) * 50)
const bandPercent = computed(() => percentOf(targetAt(trackMs.value)))

function bandClass() {
  if (running.value) return onTrack.value ? 'bg-accent' : 'bg-accent/25'
  return attempt.value.startPose === 0 ? 'bg-accent/25' : wheel.value ? 'pulse-zone' : 'bg-line'
}

const roadPath = computed(() => {
  const points: string[] = []
  for (let step = 0; step <= LOOK_AHEAD_STEPS; step++) {
    const ms = trackMs.value + (step / LOOK_AHEAD_STEPS) * LOOK_AHEAD_MS
    if (ms > TRACKING_MS) break
    points.push(`${percentOf(targetAt(ms)).toFixed(2)} ${(100 - (step / LOOK_AHEAD_STEPS) * 100).toFixed(2)}`)
  }
  return `M${points.join(' L')}`
})

const eyebrow = computed(() => {
  switch (attempt.value.phase) {
    case 'ready': return props.drill.name.toUpperCase()
    case 'countdown': return 'HOLD AT CENTER'
    case 'running': return `${secondsLeft.value} S LEFT`
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})

watch(
  () => attempt.value.phase,
  (phase) => {
    if (phase === 'running') vibrate(BUZZ_MS)
  },
)
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-10 py-4">
    <div class="flex h-[150px] w-full shrink-0 flex-col gap-2 text-center sm:h-[188px]">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="attempt.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">Hold the wheel at center</h1>
        <h1 v-else-if="attempt.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px]">
          {{ points }}<span class="text-[32px] text-muted sm:text-[56px]"> pts</span>
        </h1>
      </div>
    </div>

    <DrillResult v-if="attempt.phase === 'result'" :drill="drill" caption="More is steadier" @again="reset" />

    <div v-else class="flex w-full max-w-[880px] flex-col" :class="{ 'opacity-40': !wheel }">
      <svg class="h-28 w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path :d="roadPath" fill="none" stroke="var(--color-line)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linecap="round" />
      </svg>
      <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
        <div
          class="absolute inset-y-0 -translate-x-1/2"
          :class="bandClass()"
          :style="{ left: `${bandPercent}%`, width: `${bandWidthPercent}%` }"
        ></div>
        <div v-if="wheel" class="absolute inset-0" :style="{ transform: `translateX(${markerPercent}%)` }">
          <div class="absolute inset-y-2 left-0 w-1 -translate-x-1/2 rounded-sm bg-ink"></div>
        </div>
      </div>
      <div class="mt-3 flex justify-between text-[13px] text-muted">
        <span>Left</span>
        <span>Keep the marker inside the band</span>
        <span>Right</span>
      </div>
    </div>
  </main>
</template>
