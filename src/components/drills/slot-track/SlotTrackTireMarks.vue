<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { rearWheelsOf, type Car } from './physics.ts'
import type { Track, Vec } from './track.ts'

const MARK_FROM_SLIP = 0.75
const MARK_FULL_AT_SLIP = 1.2
const MARK_SPACING = 4
const MARK_WIDTH = 6
const MARK_DARKNESS = 0.7
const MARK_FADE_MS = 4000

const props = defineProps<{ track: Track; car: Car }>()

type Mark = { from: Vec; to: Vec; strength: number; at: number }
const marks = shallowRef<Mark[]>([])
let lastMarked = rearWheelsOf(props.track, props.car)

function layMarks(from: Vec, to: Vec, strength: number, at: number): Mark[] {
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  const pointAt = (step: number): Vec => {
    const part = (step * MARK_SPACING) / distance
    return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }
  }
  return Array.from({ length: Math.floor(distance / MARK_SPACING) }, (_, step) => ({ from: pointAt(step), to: pointAt(step + 1), strength, at }))
}

watch(() => props.car, (car) => {
  const at = performance.now()
  const wheels = rearWheelsOf(props.track, car)
  const strength = Math.min(1, (car.rearSlip - MARK_FROM_SLIP) / (MARK_FULL_AT_SLIP - MARK_FROM_SLIP))
  const laid = wheels.map((wheel, side) => (strength > 0 ? layMarks(lastMarked[side]!, wheel, strength, at) : []))
  lastMarked = wheels.map((wheel, side) => (strength > 0 ? (laid[side]!.at(-1)?.to ?? lastMarked[side]!) : wheel))
  marks.value = [...marks.value.filter((mark) => at - mark.at < MARK_FADE_MS), ...laid.flat()]
})

function lightestFirst() {
  const now = performance.now()
  return marks.value
    .map((mark) => ({ ...mark, darkness: MARK_DARKNESS * mark.strength * Math.max(0, 1 - (now - mark.at) / MARK_FADE_MS) }))
    .sort((a, b) => a.darkness - b.darkness)
}
</script>

<template>
  <g class="mix-blend-multiply" :stroke-width="MARK_WIDTH" stroke-linecap="round">
    <line v-for="({ from, to, darkness }, index) in lightestFirst()" :key="index" :x1="from.x" :y1="from.y" :x2="to.x" :y2="to.y" :stroke="`rgb(${255 * (1 - darkness)} ${255 * (1 - darkness)} ${255 * (1 - darkness)})`" />
  </g>
</template>
