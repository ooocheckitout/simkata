<template>
  <div class="demo flex justify-center gap-3" role="img" aria-label="Animation: five red start lights come on one by one, then all turn green.">
    <span v-for="light in 5" :key="light" class="flex flex-col gap-1.5 rounded-lg border border-line bg-[#111316] p-1.5">
      <span v-for="lamp in 2" :key="lamp" class="lamp size-5 rounded-full" :class="`light${light}`"></span>
    </span>
  </div>
</template>

<style scoped>
.lamp {
  animation-duration: 8s;
  animation-iteration-count: infinite;
  animation-timing-function: steps(1, end);
}
.lamp { background: #1d2025; }
.light1 { animation-name: light1; }
.light2 { animation-name: light2; }
.light3 { animation-name: light3; }
.light4 { animation-name: light4; }
.light5 { animation-name: light5; }

@keyframes light1 { 0%, 10% { background: #1d2025; } 10.01%, 70% { background: #e10600; } 70.01%, 90% { background: #12c46b; } 90.01%, 100% { background: #1d2025; } }
@keyframes light2 { 0%, 20% { background: #1d2025; } 20.01%, 70% { background: #e10600; } 70.01%, 90% { background: #12c46b; } 90.01%, 100% { background: #1d2025; } }
@keyframes light3 { 0%, 30% { background: #1d2025; } 30.01%, 70% { background: #e10600; } 70.01%, 90% { background: #12c46b; } 90.01%, 100% { background: #1d2025; } }
@keyframes light4 { 0%, 40% { background: #1d2025; } 40.01%, 70% { background: #e10600; } 70.01%, 90% { background: #12c46b; } 90.01%, 100% { background: #1d2025; } }
@keyframes light5 { 0%, 50% { background: #1d2025; } 50.01%, 70% { background: #e10600; } 70.01%, 90% { background: #12c46b; } 90.01%, 100% { background: #1d2025; } }

@media (prefers-reduced-motion: reduce) {
  .lamp { animation-play-state: paused; animation-delay: -5s; }
}
</style>
