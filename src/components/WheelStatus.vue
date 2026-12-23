<script setup lang="ts">
import { computed } from 'vue'
import SettingsDialog from './SettingsDialog.vue'
import CogIcon from './icons/CogIcon.vue'
import { useWheel } from '../composables/useWheel.ts'

const { wheel, isConfigured, connectedDevices, selectedDevices, settingsOpen } = useWheel()

const wheelStatus = computed(() => {
  if (!isConfigured.value && !connectedDevices.value.length) return { label: 'No device yet', dot: 'bg-[#5A6068]' }
  if (!isConfigured.value) return { label: 'Choose your devices', dot: 'bg-accent' }
  if (wheel.value) return { label: wheel.value.name, dot: 'bg-ok' }
  const { steering, pedals } = selectedDevices.value
  const missing = [steering!, pedals!].find(({ key }) => !connectedDevices.value.some((device) => device.key === key))
  return { label: missing ? `${missing.name} not connected` : 'Assigned axis not found', dot: 'bg-[#5A6068]' }
})
</script>

<template>
  <div class="pointer-events-none sticky bottom-0 flex h-20 shrink-0 short:h-12 items-center justify-center px-10">
    <div class="pointer-events-auto flex items-center gap-2 rounded-full border border-line bg-bg py-2 pr-1.5 pl-3.5 text-sm" :class="wheel ? 'text-ink' : 'text-soft'" role="status">
      <span class="size-2 rounded-full" :class="wheelStatus.dot"></span>
      {{ wheelStatus.label }}
      <button
        type="button"
        class="-my-1 flex size-7 cursor-pointer items-center justify-center rounded-full text-soft hover:bg-white/5 hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
        aria-label="Device settings"
        @click="settingsOpen = true"
      >
        <CogIcon class="size-4" />
      </button>
    </div>
  </div>
  <SettingsDialog v-if="settingsOpen" @close="settingsOpen = false" />
</template>
