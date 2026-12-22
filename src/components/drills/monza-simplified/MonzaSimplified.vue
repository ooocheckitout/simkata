<script lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { COUNTDOWN_MS, split, totalTime, type Attempt, type DrillSpec } from '../../../composables/useDrill.ts'
import type { Wheel } from '../../../composables/useWheel.ts'
import { TIME } from '../../../composables/useRuns.ts'
import { useFfb } from '../../../composables/useFfb.ts'
import MonzaSimplifiedMap from './MonzaSimplifiedMap.vue'
import { drive, parkedAt, poseOf, rearWheelsOf, type Car } from './physics.ts'
import { SAMPLES, VIEW_BOX } from './track.ts'

const THROTTLE_ON = 0.05
const MAX_FRAME_S = 0.05
const SKID_FROM_SLIP = 0.6
const SKID_FADE_MS = 4000
const MAX_SKIDS = 600
const RUMBLE_FROM_SLIP = 0.35
const RUMBLE_PER_SLIP = 0.25
const MAX_RUMBLE = 0.3
const DESLOT_THUD_MS = 180

const car = shallowRef<Car>(parkedAt(0))

export const monzaSimplified: DrillSpec = {
  id: 'slot-track-monza-new-simplified',
  icon: '/icons/slot-track.svg',
  name: 'Monza New Simplified',
  tag: '1 LAP',
  blurb: 'Throttle control decides corner speed. Drive one lap on the throttle alone: push too hard and the tail slides, then the car deslots.',
  prompt: 'Hold the throttle',
  hold: 'KEEP HOLDING',
  progress: () => '',
  rules: {
    plan: () => [],
    startPose: (wheel) => (wheel.throttle >= THROTTLE_ON ? 0 : null),
    countdownMs: () => COUNTDOWN_MS,
    falseStart: () => false,
    run(attempt, wheel, now) {
      const dt = attempt.mark === null ? 0 : Math.min(MAX_FRAME_S, (now - attempt.mark) / 1000)
      car.value = drive(attempt.mark === null ? parkedAt(0) : car.value, wheel.throttle, dt)
      return car.value.s >= SAMPLES.length ? split(attempt, now, 1) : { ...attempt, mark: now }
    },
    score: totalTime,
  },
  scoring: TIME,
}
</script>

<script setup lang="ts">
const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number }>()

const parked = parkedAt(0)
const { setForce, vibrate } = useFfb()

const running = computed(() => props.attempt.mark !== null)
const shown = computed(() => (running.value ? car.value : parked))
const pose = computed(() => poseOf(shown.value))
const deslotted = computed(() => running.value && car.value.free !== null)

type Skid = { x1: number; y1: number; x2: number; y2: number; strength: number; at: number }
const skids = shallowRef<Skid[]>([])
let lastWheels = rearWheelsOf(parked)
let rumbleSign = 1

watch(running, (isRunning) => {
  if (isRunning) skids.value = []
  else setForce(0)
})

watch(car, (now, before) => {
  if (!running.value) return
  const wheels = rearWheelsOf(now)
  if (now.rearSlip > SKID_FROM_SLIP) {
    const strength = Math.min(1, (now.rearSlip - SKID_FROM_SLIP) / 2)
    const at = performance.now()
    const fresh = wheels.map((wheel, side) => ({ x1: lastWheels[side]!.x, y1: lastWheels[side]!.y, x2: wheel.x, y2: wheel.y, strength, at }))
    skids.value = [...skids.value.filter((skid) => at - skid.at < SKID_FADE_MS), ...fresh].slice(-MAX_SKIDS)
  }
  lastWheels = wheels

  if (now.free) {
    if (!before.free) vibrate(DESLOT_THUD_MS)
    return
  }
  const rumble = Math.min(MAX_RUMBLE, Math.max(0, now.rearSlip - RUMBLE_FROM_SLIP) * RUMBLE_PER_SLIP)
  if (rumble > 0 || before.rearSlip > RUMBLE_FROM_SLIP) setForce((rumbleSign = -rumbleSign) * rumble)
})

onUnmounted(() => setForce(0))

const skidOpacity = (skid: Skid) => skid.strength * Math.max(0, 1 - (performance.now() - skid.at) / SKID_FADE_MS) * 0.5
</script>

<template>
  <div class="board">
    <svg class="block size-full rounded-3xl border border-line bg-[#111316]" :viewBox="VIEW_BOX" role="img" :aria-label="deslotted ? 'Car deslotted' : 'Monza slot track with car'">
      <defs>
        <filter id="car-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <MonzaSimplifiedMap />
      <line v-for="(skid, index) in skids" :key="index" :x1="skid.x1" :y1="skid.y1" :x2="skid.x2" :y2="skid.y2" stroke="#050506" stroke-width="4" stroke-linecap="round" :stroke-opacity="skidOpacity(skid)" />
      <g :transform="`translate(${pose.x} ${pose.y}) rotate(${pose.degrees})`">
        <rect x="-41" y="-9" width="44" height="18" rx="7" fill="black" opacity="0.45" filter="url(#car-shadow)" />
        <image href="/icons/slot-car.svg" x="-42" y="-12" width="48" height="24" />
      </g>
    </svg>
  </div>
  <div class="flex shrink-0 items-center gap-4 font-mono text-[11px] tracking-[0.08em] text-muted">
    THROTTLE
    <div class="relative h-1.5 flex-1 overflow-hidden rounded-full bg-line">
      <div class="absolute inset-y-0 left-0 bg-accent" :style="{ width: `${wheel.throttle * 100}%` }"></div>
    </div>
  </div>
</template>
