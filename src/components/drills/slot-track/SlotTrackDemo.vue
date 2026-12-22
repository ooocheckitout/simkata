<script setup lang="ts">
import SlotTrackCar from './SlotTrackCar.vue'
import SlotTrackMap from './SlotTrackMap.vue'
import { VIEW_BOX, type Track } from './track.ts'

defineProps<{ track: Track }>()
</script>

<template>
  <div role="img" :aria-label="`Animation: a slot car laps the ${track.name} track.`">
    <svg class="mx-auto block max-h-60 short:max-h-40" :viewBox="VIEW_BOX" aria-hidden="true">
      <SlotTrackMap :track="track" />
      <g class="drop-shadow-[2.5px_4px_1px_rgb(0_0_0/0.6)]">
        <g class="car" :style="{ offsetPath: `path('${track.path}')` }">
          <SlotTrackCar />
        </g>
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
