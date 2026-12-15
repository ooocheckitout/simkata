<template>
  <div class="demo flex items-center gap-6" role="img" aria-label="Animation: the wheel flicks a little right and back to center, then snaps far left, holds, and unwinds to center.">
    <img src="/icons/wheel.svg" alt="" class="wheel size-16 shrink-0" />
    <div class="flex flex-1 flex-col gap-2">
      <div class="relative h-10 overflow-hidden rounded-lg border border-line bg-[#111316]">
        <div class="absolute inset-y-0 left-1/2 w-[3%] -translate-x-1/2 bg-line"></div>
        <div class="absolute inset-y-0 left-[60%] w-[3%] -translate-x-1/2 bg-accent/60"></div>
        <div class="absolute inset-y-0 left-[12%] w-[3%] -translate-x-1/2 bg-accent/60"></div>
        <div class="marker absolute inset-0">
          <div class="absolute inset-y-1.5 left-0 w-1 -translate-x-1/2 rounded-sm bg-accent"></div>
        </div>
      </div>
      <div class="relative h-lh font-mono text-[11px] tracking-[0.08em] text-muted">
        <span class="absolute left-1/2 -translate-x-1/2">CENTER</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel, .marker {
  animation-duration: 4.8s;
  animation-iteration-count: infinite;
  animation-timing-function: cubic-bezier(.2, 0, .2, 1);
}
.wheel { animation-name: wheel; }
.marker { animation-name: marker; }

@keyframes wheel {
  0%, 5%, 25%, 40%, 85%, 100% { transform: rotate(0deg); }
  12%, 18% { transform: rotate(30deg); }
  48%, 70% { transform: rotate(-140deg); }
}
@keyframes marker {
  0%, 5%, 25%, 40%, 85%, 100% { transform: translateX(50%); }
  12%, 18% { transform: translateX(60%); }
  48%, 70% { transform: translateX(12%); }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .marker { animation-play-state: paused; animation-delay: -2.6s; }
}
</style>
