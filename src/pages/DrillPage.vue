<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { drillById } from '../components/drills/index.ts'
import UnsupportedWheel from '../components/UnsupportedWheel.vue'
import SignInDialog from '../components/SignInDialog.vue'
import { useWheel } from '../composables/useWheel.ts'
import { useAuth } from '../composables/useAuth.ts'

const props = defineProps<{ id: string }>()

const { wheel, unsupportedPad } = useWheel()
const { user, authReady } = useAuth()
const router = useRouter()
const drill = computed(() => drillById(props.id)!)

const wheelStatus = computed(() => {
  if (wheel.value) return { label: wheel.value.preset.name, dot: 'bg-ok' }
  if (unsupportedPad.value) return { label: 'Unknown wheel', dot: 'bg-accent' }
  return { label: 'No wheel yet', dot: 'bg-[#5A6068]' }
})
</script>

<template>
  <UnsupportedWheel v-if="!wheel && unsupportedPad" :name="unsupportedPad.name" :wheel-key="unsupportedPad.key" />
  <component :is="drill.component" v-else :key="drill.id" :definition="drill" />
  <div class="flex h-20 shrink-0 items-center justify-center px-10">
    <div class="flex items-center gap-2 rounded-full border border-line px-3.5 py-2 text-sm" :class="wheel ? 'text-ink' : 'text-soft'" role="status">
      <span class="size-2 rounded-full" :class="wheelStatus.dot"></span>
      {{ wheelStatus.label }}
    </div>
  </div>
  <SignInDialog :open="authReady && !user" :drill-name="drill.name" cancel-label="All drills" @close="router.push('/')" />
</template>
