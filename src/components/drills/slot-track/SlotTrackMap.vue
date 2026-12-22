<script setup lang="ts">
import { computed } from 'vue'
import { EDGE_WIDTH, ROAD_WIDTH, type Track } from './track.ts'

const props = defineProps<{ track: Track }>()

const start = computed(() => props.track.samples[0]!)
</script>

<template>
  <g fill="none" stroke-linejoin="round">
    <path :d="track.path" stroke="#33373E" :stroke-width="ROAD_WIDTH + 2 * EDGE_WIDTH" />
    <path v-for="kerb in track.kerbs" :key="kerb.path" :d="kerb.path" stroke="var(--color-muted)" :stroke-width="EDGE_WIDTH" :stroke-dasharray="kerb.block" />
    <path :d="track.path" stroke="#24262B" :stroke-width="ROAD_WIDTH" />
    <slot />
    <path :d="track.path" stroke="var(--color-accent)" stroke-width="3" />
    <path :transform="`translate(${start.x} ${start.y}) rotate(${(start.heading * 180) / Math.PI})`" d="M0 -27 V27" stroke="white" stroke-width="6" stroke-dasharray="6" />
  </g>
</template>
