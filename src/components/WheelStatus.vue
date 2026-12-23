<script setup lang="ts">
import { computed } from 'vue'
import SettingsDialog from './SettingsDialog.vue'
import CogIcon from './icons/CogIcon.vue'
import { isFullyMapped, useWheel } from '../composables/useWheel.ts'

const { wheel, settingsOpen } = useWheel()

const wheelStatus = computed(() => {
  if (!wheel.value) return { label: 'No wheel yet', dot: 'bg-[#5A6068]' }
  const { name } = wheel.value
  if (!isFullyMapped(wheel.value)) return { label: `${name} · pedals not assigned`, dot: 'bg-accent' }
  return { label: name, dot: 'bg-ok' }
})
</script>

<template>
  <div class="pointer-events-none sticky bottom-0 flex h-20 shrink-0 short:h-12 items-center justify-center px-10">
    <div class="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-bg py-2 pl-3.5 text-sm" :class="wheel ? 'pr-1.5 text-ink' : 'pr-3.5 text-soft'" role="status">
      <span class="size-2 rounded-full" :class="wheelStatus.dot"></span>
      {{ wheelStatus.label }}
      <button
        v-if="wheel"
        type="button"
        class="-my-1 flex size-7 cursor-pointer items-center justify-center rounded-full text-soft hover:bg-white/5 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
        aria-label="Wheel settings"
        @click="settingsOpen = true"
      >
        <CogIcon class="size-4" />
      </button>
    </div>
  </div>
  <SettingsDialog v-if="settingsOpen && wheel" :wheel="wheel" @close="settingsOpen = false" />
</template>
