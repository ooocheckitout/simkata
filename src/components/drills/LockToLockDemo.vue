<template>
  <div class="demo flex items-center gap-6" role="img" aria-label="Animation: the wheel turns from full left lock to full right lock and back, and the bar marker follows into each lock zone.">
    <svg class="wheel size-16 shrink-0" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="44" fill="none" stroke="#F2F2F0" stroke-width="8" />
      <circle cx="60" cy="60" r="9" fill="none" stroke="#F2F2F0" stroke-width="6" />
      <path d="M20 60H51M69 60H100M60 69V100" stroke="#F2F2F0" stroke-width="7" stroke-linecap="round" />
      <rect x="56" y="12" width="8" height="12" rx="2" fill="#FF7A1A" />
    </svg>
    <div class="flex flex-1 flex-col gap-2">
      <div class="relative h-10 overflow-hidden rounded-lg border border-line bg-[#111316]">
        <div class="zone-l absolute inset-y-0 left-0 w-[6%] bg-line"></div>
        <div class="zone-r absolute inset-y-0 right-0 w-[6%] bg-line"></div>
        <div class="absolute inset-y-2 left-1/2 w-px bg-[#3A3F47]"></div>
        <div class="marker absolute inset-0">
          <div class="absolute inset-y-1.5 left-0 w-1.5 -translate-x-1/2 rounded-sm bg-accent"></div>
        </div>
      </div>
      <div class="flex justify-between font-mono text-[11px] tracking-[0.08em] text-muted">
        <span class="label-l">LEFT LOCK</span>
        <span class="label-r">RIGHT LOCK</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.wheel, .marker, .zone-l, .zone-r, .label-l, .label-r {
  animation-duration: 3.2s;
  animation-iteration-count: infinite;
}
.wheel { animation-name: wheel; }
.marker { animation-name: marker; }
.zone-l { animation-name: zone-l; }
.zone-r { animation-name: zone-r; }
.label-l { animation-name: label-l; }
.label-r { animation-name: label-r; }

@keyframes wheel {
  0%, 15% { transform: rotate(-90deg); animation-timing-function: cubic-bezier(.6, 0, .4, 1); }
  45%, 60% { transform: rotate(90deg); animation-timing-function: cubic-bezier(.6, 0, .4, 1); }
  90%, 100% { transform: rotate(-90deg); }
}
@keyframes marker {
  0%, 15% { transform: translateX(3%); animation-timing-function: cubic-bezier(.6, 0, .4, 1); }
  45%, 60% { transform: translateX(97%); animation-timing-function: cubic-bezier(.6, 0, .4, 1); }
  90%, 100% { transform: translateX(3%); }
}
@keyframes zone-l {
  0%, 15%, 90%, 100% { background: rgb(255 122 26 / 0.3); }
  20%, 85% { background: var(--color-line); }
}
@keyframes zone-r {
  0%, 40%, 65%, 100% { background: var(--color-line); }
  45%, 60% { background: rgb(255 122 26 / 0.3); }
}
@keyframes label-l {
  0%, 15%, 90%, 100% { color: var(--color-accent); }
  20%, 85% { color: var(--color-muted); }
}
@keyframes label-r {
  0%, 40%, 65%, 100% { color: var(--color-muted); }
  45%, 60% { color: var(--color-accent); }
}

@media (prefers-reduced-motion: reduce) {
  .wheel, .marker, .zone-l, .zone-r, .label-l, .label-r { animation-play-state: paused; animation-delay: -1.7s; }
}
</style>
