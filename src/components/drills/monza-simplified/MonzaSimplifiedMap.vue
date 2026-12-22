<script setup lang="ts">
import { EDGE_WIDTH, KERBS, PATH, ROAD_WIDTH, SAMPLES } from './track.ts'

const start = SAMPLES[0]!
</script>

<template>
  <g fill="none" stroke-linejoin="round">
    <path :d="PATH" stroke="#33373E" :stroke-width="ROAD_WIDTH + 2 * EDGE_WIDTH" />
    <path v-for="kerb in KERBS" :key="kerb.path" :d="kerb.path" stroke="var(--color-muted)" :stroke-width="EDGE_WIDTH" :stroke-dasharray="kerb.block" />
    <path :d="PATH" stroke="#24262B" :stroke-width="ROAD_WIDTH" />
    <slot />
    <path :d="PATH" stroke="var(--color-accent)" stroke-width="3" />
    <path :transform="`translate(${start.x} ${start.y}) rotate(${(start.heading * 180) / Math.PI})`" d="M0 -27 V27" stroke="white" stroke-width="6" stroke-dasharray="6" />
  </g>
</template>
