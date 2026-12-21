<script lang="ts">
import { computed } from 'vue'
import { HOLD_BEFORE_COUNTDOWN_MS, split, totalTime, type Attempt, type DrillSpec } from '../../composables/useDrill.ts'
import type { Wheel } from '../../composables/useWheel.ts'
import { TIME } from '../../composables/useRuns.ts'

const LIGHTS = 5
const LIGHT_INTERVAL_MS = 1000
const MIN_HOLD_MS = 200
const MAX_HOLD_MS = 3000
const BRAKE_ON = 0.10
const FULL_THROTTLE = 0.90
const THROTTLE_EARLY = 0.1
const TONES = {
  ok: { mark: 'bg-ink', fill: 'bg-ok' },
  bad: { mark: 'bg-ink', fill: 'bg-[#ff3b2f]' },
  idle: { mark: 'bg-muted', fill: 'bg-ink/70' },
}

export const lightsOut: DrillSpec = {
  id: 'lights-out',
  icon: '/icons/lights-out.svg',
  name: 'Lights Out',
  tag: 'REACTION',
  blurb: 'Race start reaction can gain a place by itself. Release the brake and floor the throttle when lights turn green.',
  prompt: 'Hold brake',
  hold: 'Keep holding',
  progress: () => 'Full throttle',
  rules: {
    plan: () => [],
    startPose: (wheel) => (wheel.brake >= BRAKE_ON ? 0 : null),
    falseStart: (wheel) => wheel.throttle >= THROTTLE_EARLY,
    countdownMs: () => (LIGHTS - 1) * LIGHT_INTERVAL_MS + MIN_HOLD_MS + Math.random() * (MAX_HOLD_MS - MIN_HOLD_MS),
    run: (attempt, wheel, now) => (wheel.brake < BRAKE_ON && wheel.throttle >= FULL_THROTTLE ? split(attempt, now, 1) : attempt),
    score: totalTime,
  },
  scoring: TIME,
}
</script>

<script setup lang="ts">
const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const green = computed(() => props.attempt.phase === 'running')
const lit = computed(() => {
  if (green.value) return LIGHTS
  if (props.attempt.phase !== 'countdown') return 0
  return Math.min(LIGHTS, Math.floor(Math.max(0, props.ms - HOLD_BEFORE_COUNTDOWN_MS) / LIGHT_INTERVAL_MS) + 1)
})

const falseStart = computed(() => props.attempt.phase === 'falseStart')
const holding = computed(() => props.attempt.phase === 'ready' || props.attempt.phase === 'countdown')

const pedals = computed(() => [
  { name: 'BRAKE', value: props.wheel.brake, threshold: BRAKE_ON, above: holding.value, dim: green.value },
  { name: 'THROTTLE', value: props.wheel.throttle, threshold: green.value ? FULL_THROTTLE : THROTTLE_EARLY, above: green.value, dim: props.attempt.phase === 'ready' },
].map((pedal) => {
  const met = pedal.above === pedal.value >= pedal.threshold
  return { ...pedal, tone: TONES[met ? 'ok' : falseStart.value ? 'bad' : 'idle'] }
}))
</script>

<template>
  <div class="contents">
    <div class="flex gap-2 sm:gap-4" role="img" :aria-label="green ? 'Lights green' : `${lit} of ${LIGHTS} red lights on`">
      <span v-for="light in LIGHTS" :key="light" class="flex flex-col gap-2 rounded-2xl border border-line bg-[#111316] p-2.5 sm:gap-3 sm:p-3.5">
        <span v-for="lamp in 2" :key="lamp" class="lamp size-12 rounded-full sm:size-16" :class="green ? 'green' : { red: light <= lit }"></span>
      </span>
    </div>
    <div class="flex gap-4 self-start">
      <div v-for="pedal in pedals" :key="pedal.name" class="flex w-20 flex-col items-center gap-2 font-mono text-[11px] tracking-[0.08em]" :class="{ 'opacity-30': pedal.dim }">
        <div class="relative h-24 w-12 overflow-hidden rounded-xl border border-line bg-panel">
          <div
            class="absolute inset-x-0 bg-white/5"
            :style="pedal.above ? { bottom: `${pedal.threshold * 100}%`, top: 0 } : { bottom: 0, top: `${(1 - pedal.threshold) * 100}%` }"
          ></div>
          <div class="absolute inset-x-0 bottom-0" :class="pedal.tone.fill" :style="{ height: `${pedal.value * 100}%` }"></div>
          <div class="absolute inset-x-0 h-0.5 translate-y-1/2" :class="pedal.tone.mark" :style="{ bottom: `${pedal.threshold * 100}%` }"></div>
        </div>
        <span class="text-muted">{{ pedal.name }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lamp {
  background: #1d2025;
  box-shadow: inset 0 0 0 2px #23272d;
}
.lamp.red {
  background: radial-gradient(circle at 35% 35%, #ff6b5e, #e10600 60%);
  box-shadow: 0 0 24px rgb(225 6 0 / 0.7), inset 0 0 0 2px #ff3b2f;
}
.lamp.green {
  background: radial-gradient(circle at 35% 35%, #8dffc4, #12c46b 60%);
  box-shadow: 0 0 24px rgb(18 196 107 / 0.7), inset 0 0 0 2px #3ddc97;
}
</style>
