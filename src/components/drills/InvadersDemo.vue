<template>
  <div class="demo flex items-center gap-6" role="img" aria-label="Animation: the wheel steers a ship under a row of invaders while it fires upward.">
    <img src="/icons/wheel.svg" alt="" class="wheel size-16 shrink-0" />
    <div class="flex flex-1 flex-col gap-2">
      <div class="relative h-16 overflow-hidden rounded-lg border border-line bg-[#111316]">
        <div class="absolute inset-x-[15%] top-2 flex justify-between">
          <img v-for="invader in 4" :key="invader" src="/icons/invader.svg" alt="" class="h-3.5 w-6" />
        </div>
        <div class="ship absolute inset-0">
          <div class="shot absolute bottom-6 left-0 h-2.5 w-0.5 -translate-x-1/2 rounded-full bg-accent"></div>
          <div class="absolute bottom-1.5 left-0 size-0 -translate-x-1/2 border-x-[7px] border-b-[12px] border-x-transparent border-b-accent"></div>
        </div>
      </div>
      <div class="flex justify-between gap-3 font-mono text-[11px] tracking-[0.08em] text-muted">
        <span>STEER</span>
        <span class="text-accent">THROTTLE FIRES</span>
        <span>BRAKE SHIELDS</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel, .ship {
  animation-duration: 6s;
  animation-iteration-count: infinite;
  animation-timing-function: cubic-bezier(.6, 0, .4, 1);
}
.wheel { animation-name: wheel; }
.ship { animation-name: ship; }
.shot { animation: shot 0.5s linear infinite; }

@keyframes wheel {
  0%, 100% { transform: rotate(-60deg); }
  25% { transform: rotate(-20deg); }
  50% { transform: rotate(20deg); }
  75% { transform: rotate(60deg); }
}
@keyframes ship {
  0%, 100% { transform: translateX(16%); }
  25% { transform: translateX(39%); }
  50% { transform: translateX(61%); }
  75% { transform: translateX(84%); }
}
@keyframes shot {
  from { transform: translate(-50%, 0); opacity: 1; }
  to { transform: translate(-50%, -32px); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .ship, .shot { animation-play-state: paused; }
}
</style>
