<script setup lang="ts">
import { computed, watch } from 'vue'
import type { Drill } from './index.ts'
import DrillResult from './DrillResult.vue'
import { SETTLE_MS, SIDE_DEGREES, SIDE_TARGET_COUNT, ZONE_DEGREES, sideTargetOf, sumOf, useDrill } from '../../composables/useDrill.ts'
import { useWheel } from '../../composables/useWheel.ts'
import { toSeconds } from '../../composables/useRuns.ts'
import { useFfb } from '../../composables/useFfb.ts'

const props = defineProps<{ drill: Drill }>()

const { wheel, frameTime } = useWheel()
const { attempt, isNewBest, reset, msSinceStart, countdownDigit } = useDrill(props.drill)
const { vibrate } = useFfb()

const BUZZ_MS = 80
const ZONE_DONE_BUZZ_MS = 40
const ZONES = [-SIDE_DEGREES, 0, SIDE_DEGREES]
const halfRotation = computed(() => (wheel.value?.rotation ?? 900) / 2)
const percentOf = (degrees: number) => 50 + Math.max(-1, Math.min(1, degrees / halfRotation.value)) * 50
const zoneWidthPercent = computed(() => (ZONE_DEGREES / halfRotation.value) * 100)

const target = computed(() => (attempt.value.phase === 'running' ? sideTargetOf(attempt.value) : 0))
const markerPercent = computed(() => 50 + Math.max(-1, Math.min(1, wheel.value?.steering ?? 0)) * 50)
const settleFraction = computed(() => (attempt.value.mark === null ? 0 : Math.min(1, (frameTime.value - attempt.value.mark) / SETTLE_MS)))
const targetName = computed(() => (target.value === 0 ? 'CENTER' : target.value > 0 ? 'RIGHT TURN' : 'LEFT TURN'))

const eyebrow = computed(() => {
  switch (attempt.value.phase) {
    case 'ready': return props.drill.name.toUpperCase()
    case 'countdown': return 'HOLD AT CENTER'
    case 'running': return `${targetName.value} · ${SIDE_TARGET_COUNT - attempt.value.splits.length} TO GO`
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})

watch(
  () => attempt.value.splits.length,
  (completedZones) => {
    if (completedZones) vibrate(ZONE_DONE_BUZZ_MS)
  },
)

watch(
  () => attempt.value.phase,
  (phase) => {
    if (phase === 'running') vibrate(BUZZ_MS)
  },
)

function zoneClass(zone: number) {
  const { phase } = attempt.value
  if (phase === 'running') return zone === target.value ? 'bg-accent/25' : 'bg-line/60'
  if (zone !== 0) return 'bg-line/60'
  return attempt.value.startPose === 0 ? 'bg-accent/25' : wheel.value ? 'pulse-zone' : 'bg-line'
}
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-10 py-4">
    <div class="flex h-[150px] w-full shrink-0 flex-col gap-2 text-center sm:h-[188px]">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="attempt.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">Hold the wheel at center</h1>
        <h1 v-else-if="attempt.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px]">
          {{ attempt.phase === 'result' ? toSeconds(sumOf(attempt.splits)) : toSeconds(msSinceStart) }}<span class="text-[32px] text-muted sm:text-[56px]"> s</span>
        </h1>
      </div>
    </div>

    <DrillResult v-if="attempt.phase === 'result'" :drill="drill" caption="Shorter is faster" @again="reset" />

    <div v-else class="flex w-full max-w-[880px] flex-col gap-3" :class="{ 'opacity-40': !wheel }">
      <div class="relative h-14 overflow-hidden rounded-xl border border-line bg-panel">
        <div
          v-for="zone in ZONES"
          :key="zone"
          class="absolute inset-y-0 -translate-x-1/2"
          :class="zoneClass(zone)"
          :style="{ left: `${percentOf(zone)}%`, width: `${zoneWidthPercent}%` }"
        >
          <div
            v-if="attempt.phase === 'running' && zone === target"
            class="absolute inset-x-0 bottom-0 bg-accent"
            :style="{ height: `${settleFraction * 100}%` }"
          ></div>
        </div>
        <div v-if="wheel" class="absolute inset-0" :style="{ transform: `translateX(${markerPercent}%)` }">
          <div class="absolute inset-y-2 left-0 w-1 -translate-x-1/2 rounded-sm bg-ink"></div>
        </div>
      </div>
      <div class="relative h-5 text-[13px] text-muted">
        <span
          v-for="zone in ZONES"
          :key="zone"
          class="absolute -translate-x-1/2"
          :class="{ 'text-ink': attempt.phase === 'running' && zone === target }"
          :style="{ left: `${percentOf(zone)}%` }"
        >{{ zone === 0 ? 'Center' : `${SIDE_DEGREES}° ${zone > 0 ? 'right' : 'left'}` }}</span>
      </div>
    </div>
  </main>
</template>
