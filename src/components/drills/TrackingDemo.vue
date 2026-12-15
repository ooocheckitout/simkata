<template>
  <div class="demo flex items-center gap-6" role="img" aria-label="Animation: a target band drifts left and right and the wheel marker follows it.">
    <img src="/icons/wheel.svg" alt="" class="wheel size-16 shrink-0" />
    <div class="flex flex-1 flex-col gap-2">
      <div class="relative h-10 overflow-hidden rounded-lg border border-line bg-[#111316]">
        <div class="band absolute inset-0">
          <div class="absolute inset-y-0 left-0 w-[5%] -translate-x-1/2 bg-ok/40"></div>
        </div>
        <div class="marker absolute inset-0">
          <div class="absolute inset-y-1.5 left-0 w-1 -translate-x-1/2 rounded-sm bg-accent"></div>
        </div>
      </div>
      <div class="flex justify-between font-mono text-[11px] tracking-[0.08em] text-muted">
        <span>LEFT</span>
        <span>STAY IN THE BAND</span>
        <span>RIGHT</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel, .band, .marker {
  animation-duration: 6s;
  animation-iteration-count: infinite;
  animation-timing-function: ease-in-out;
}
.wheel { animation-name: wheel; }
.band { animation-name: track; }
.marker { animation-name: track; animation-delay: 0.12s; }

@keyframes wheel {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(60deg); }
  45% { transform: rotate(10deg); }
  70% { transform: rotate(-75deg); }
}
@keyframes track {
  0%, 100% { transform: translateX(50%); }
  25% { transform: translateX(67%); }
  45% { transform: translateX(53%); }
  70% { transform: translateX(29%); }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .band, .marker { animation-play-state: paused; animation-delay: -1.5s; }
}
</style>
