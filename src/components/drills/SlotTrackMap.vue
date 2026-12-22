<script setup lang="ts">
import { computed } from 'vue'
import { EDGE_WIDTH, layOut, ROAD_WIDTH } from '../../composables/slotTrack.ts'
import type { Track } from '../../composables/slotTracks.ts'

const props = defineProps<{ track: Track }>()

const layout = computed(() => layOut(props.track))
const start = computed(() => layout.value.samples[0]!)
</script>

<template>
  <g fill="none" stroke-linejoin="round">
    <path :d="layout.path" stroke="#33373E" :stroke-width="ROAD_WIDTH + 2 * EDGE_WIDTH" />
    <path v-for="kerb in layout.kerbs" :key="kerb.path" :d="kerb.path" stroke="var(--color-muted)" :stroke-width="EDGE_WIDTH" :stroke-dasharray="kerb.block" />
    <path :d="layout.path" stroke="#24262B" :stroke-width="ROAD_WIDTH" />
    <path :d="layout.path" stroke="var(--color-accent)" stroke-width="3" />
    <path :transform="`translate(${start.x} ${start.y}) rotate(${(start.heading * 180) / Math.PI})`" d="M0 -25 V25" stroke="white" stroke-width="6" stroke-dasharray="5.56" />
  </g>
</template>
