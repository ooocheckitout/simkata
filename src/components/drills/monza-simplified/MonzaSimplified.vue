<script lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { COUNTDOWN_MS, split, totalTime, type Attempt, type DrillSpec } from '../../../composables/useDrill.ts'
import type { Wheel } from '../../../composables/useWheel.ts'
import { TIME } from '../../../composables/useRuns.ts'
import { useFfb } from '../../../composables/useFfb.ts'
import MonzaSimplifiedCar from './MonzaSimplifiedCar.vue'
import MonzaSimplifiedMap from './MonzaSimplifiedMap.vue'
import MonzaSimplifiedTireMarks from './MonzaSimplifiedTireMarks.vue'
import { drive, parkedAt, poseOf, type Car } from './physics.ts'
import { SAMPLES, VIEW_BOX } from './track.ts'

const THROTTLE_ON = 0.05
const MAX_FRAME_S = 0.05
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

let rumbleSign = 1

watch(running, (isRunning) => {
  if (!isRunning) setForce(0)
})

watch(car, (now, before) => {
  if (!running.value) return
  if (now.free) {
    if (!before.free) vibrate(DESLOT_THUD_MS)
    return
  }
  const rumble = Math.min(MAX_RUMBLE, Math.max(0, now.rearSlip - RUMBLE_FROM_SLIP) * RUMBLE_PER_SLIP)
  if (rumble > 0 || before.rearSlip > RUMBLE_FROM_SLIP) setForce((rumbleSign = -rumbleSign) * rumble)
})

onUnmounted(() => setForce(0))
</script>

<template>
  <div class="board tall-board">
    <svg class="block size-full rounded-3xl border border-line bg-[#111316]" :viewBox="VIEW_BOX" role="img" :aria-label="deslotted ? 'Car deslotted' : 'Monza slot track with car'">
      <MonzaSimplifiedMap>
        <MonzaSimplifiedTireMarks :key="attempt.startedAt" :car="shown" />
      </MonzaSimplifiedMap>
      <g class="drop-shadow-[2.5px_4px_1px_rgb(0_0_0/0.6)]">
        <g :transform="`translate(${pose.x} ${pose.y}) rotate(${pose.degrees})`">
          <MonzaSimplifiedCar />
        </g>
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
