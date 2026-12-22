<script setup lang="ts">
import MonzaSimplifiedMap from './MonzaSimplifiedMap.vue'
import { PATH, VIEW_BOX } from './track.ts'
</script>

<template>
  <div role="img" aria-label="Animation: a slot car laps the Monza track.">
    <svg class="mx-auto block max-h-60" :viewBox="VIEW_BOX" aria-hidden="true">
      <MonzaSimplifiedMap />
      <g class="car" :style="{ offsetPath: `path('${PATH}')` }">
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
