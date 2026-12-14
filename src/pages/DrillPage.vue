<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Drill } from '../components/drills/index.ts'
import UnsupportedWheel from '../components/UnsupportedWheel.vue'
import SignInDialog from '../components/SignInDialog.vue'
import { useWheel } from '../composables/useWheel.ts'
import { useAuth } from '../composables/useAuth.ts'

defineProps<{ drill: Drill }>()

const router = useRouter()
const { wheel, unsupportedPad } = useWheel()
const { user, authReady } = useAuth()

const wheelStatus = computed(() => {
  if (wheel.value) return { label: wheel.value.name, dot: 'bg-ok' }
  if (unsupportedPad.value) return { label: 'Unknown wheel', dot: 'bg-accent' }
  return { label: 'No wheel yet', dot: 'bg-[#5A6068]' }
})
</script>

<template>
  <UnsupportedWheel v-if="!wheel && unsupportedPad" :name="unsupportedPad.name" :wheel-key="unsupportedPad.key" />
  <component :is="drill.screen" v-else :key="drill.id" :drill="drill" />
  <div class="flex h-20 shrink-0 items-center justify-center px-10">
    <div class="flex items-center gap-2 rounded-full border border-line px-3.5 py-2 text-sm" :class="wheel ? 'text-ink' : 'text-soft'" role="status">
      <span class="size-2 rounded-full" :class="wheelStatus.dot"></span>
      {{ wheelStatus.label }}
    </div>
  </div>
  <SignInDialog v-if="authReady && !user" :drill-name="drill.name" @cancel="router.push('/')" />
</template>
