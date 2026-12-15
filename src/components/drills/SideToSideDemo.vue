<template>
  <div class="demo flex items-center gap-6" role="img" aria-label="Animation: the wheel turns right, back to center, left, and back to center, and the bar marker stops in each zone.">
    <img src="/icons/wheel.svg" alt="" class="wheel size-16 shrink-0" />
    <div class="flex flex-1 flex-col gap-2">
      <div class="relative h-10 overflow-hidden rounded-lg border border-line bg-[#111316]">
        <div class="absolute inset-y-0 left-1/4 w-[3%] -translate-x-1/2 bg-line"></div>
        <div class="absolute inset-y-0 left-1/2 w-[3%] -translate-x-1/2 bg-line"></div>
        <div class="absolute inset-y-0 left-3/4 w-[3%] -translate-x-1/2 bg-line"></div>
        <div class="marker absolute inset-0">
          <div class="absolute inset-y-1.5 left-0 w-1 -translate-x-1/2 rounded-sm bg-accent"></div>
        </div>
      </div>
      <div class="relative h-lh font-mono text-[11px] tracking-[0.08em] text-muted">
        <span class="absolute left-1/4 -translate-x-1/2">LEFT</span>
        <span class="absolute left-1/2 -translate-x-1/2">CENTER</span>
        <span class="absolute left-3/4 -translate-x-1/2">RIGHT</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel, .marker {
  animation-duration: 4.8s;
  animation-iteration-count: infinite;
  animation-timing-function: cubic-bezier(.6, 0, .4, 1);
}
.wheel { animation-name: wheel; }
.marker { animation-name: marker; }

@keyframes wheel {
  0%, 10%, 40%, 60%, 90%, 100% { transform: rotate(0deg); }
  20%, 30% { transform: rotate(90deg); }
  70%, 80% { transform: rotate(-90deg); }
}
@keyframes marker {
  0%, 10%, 40%, 60%, 90%, 100% { transform: translateX(50%); }
  20%, 30% { transform: translateX(75%); }
  70%, 80% { transform: translateX(25%); }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .marker { animation-play-state: paused; animation-delay: -1.2s; }
}
</style>
