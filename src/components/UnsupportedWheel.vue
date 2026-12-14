<script setup lang="ts">
import supportedWheels from '../wheels.json'

defineProps<{ name: string; wheelKey: string }>()
</script>

<template>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-6 py-8">
    <div class="flex flex-col gap-3 text-center">
      <div class="font-mono text-sm text-accent">{{ name }} · {{ wheelKey }}</div>
      <h1 class="font-display text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">Not supported yet</h1>
    </div>
    <ul class="flex w-full max-w-[480px] flex-col gap-2" aria-label="Supported wheels">
      <li v-for="supported in supportedWheels" :key="supported.name" class="flex items-center justify-between rounded-xl border border-line bg-panel px-5 py-4">
        <span>{{ supported.name }}</span>
        <span class="font-mono text-[13px] text-muted">{{ supported.vendorId }}:{{ supported.productId }}</span>
      </li>
    </ul>
  </main>
</template>
