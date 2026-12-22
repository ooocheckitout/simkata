<script setup lang="ts">
import SlotTrackMap from './SlotTrackMap.vue'
import { layOut, VIEW_BOX } from '../../composables/slotTrack.ts'
import type { Track } from '../../composables/slotTracks.ts'

defineProps<{ track: Track }>()
</script>

<template>
  <div role="img" :aria-label="`Animation: a slot car laps the ${track.name} track.`">
    <svg class="mx-auto block max-h-60" :viewBox="VIEW_BOX" aria-hidden="true">
      <SlotTrackMap :track="track" />
      <g class="car" :style="{ offsetPath: `path('${layOut(track).path}')` }">
        <image href="/icons/slot-car.svg" x="-42" y="-12" width="48" height="24" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.car {
  offset-anchor: 0 0;
  transform-box: view-box;
  animation: lap 14s linear infinite;
}

@keyframes lap {
  to { offset-distance: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .car { animation: none; }
}
</style>
