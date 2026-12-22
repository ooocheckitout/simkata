<script lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { COUNTDOWN_MS, split, totalTime, type Attempt, type DrillSpec } from '../../../composables/useDrill.ts'
import type { Wheel } from '../../../composables/useWheel.ts'
import { TIME } from '../../../composables/useRuns.ts'
import { useFfb } from '../../../composables/useFfb.ts'
import SlotTrackCar from './SlotTrackCar.vue'
import SlotTrackMap from './SlotTrackMap.vue'
import SlotTrackTireMarks from './SlotTrackTireMarks.vue'
import { drive, parkedAt, poseOf, type Car } from './physics.ts'
import { TRACKS, VIEW_BOX, type Track } from './track.ts'

const THROTTLE_ON = 0.05
const MAX_FRAME_S = 0.05
const RUMBLE_FROM_SLIP = 0.35
const RUMBLE_PER_SLIP = 0.25
const MAX_RUMBLE = 0.3
const DESLOT_THUD_MS = 180

const car = shallowRef<Car>(parkedAt(TRACKS[0]!, 0))

export function slotTrackOn(track: Track): DrillSpec {
  return {
    id: track.id,
    icon: '/icons/slot-track.svg',
    name: track.name,
    tags: ['Throttle'],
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
        car.value = drive(track, attempt.mark === null ? parkedAt(track, 0) : car.value, wheel.throttle, dt)
        return car.value.s >= track.samples.length ? split(attempt, now, 1) : { ...attempt, mark: now }
      },
      score: totalTime,
    },
    scoring: TIME,
  }
}
</script>

<script setup lang="ts">
const props = defineProps<{ attempt: Attempt; wheel: Wheel; ms: number; track: Track }>()

const parked = parkedAt(props.track, 0)
const { setForce, vibrate } = useFfb()

const running = computed(() => props.attempt.mark !== null)
const shown = computed(() => (running.value ? car.value : parked))
const pose = computed(() => poseOf(props.track, shown.value))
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
    <svg class="block size-full rounded-3xl border border-line bg-[#111316]" :viewBox="VIEW_BOX" role="img" :aria-label="deslotted ? 'Car deslotted' : `${track.name} slot track with car`">
      <SlotTrackMap :track="track">
        <SlotTrackTireMarks :key="attempt.startedAt" :track="track" :car="shown" />
      </SlotTrackMap>
      <g class="drop-shadow-[2.5px_4px_1px_rgb(0_0_0/0.6)]">
        <g :transform="`translate(${pose.x} ${pose.y}) rotate(${pose.degrees})`">
          <SlotTrackCar />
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
