<script setup lang="ts">
import { computed, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { Drill } from '../components/drills/index.ts'
import DrillScreen from '../components/drills/DrillScreen.vue'
import SignInDialog from '../components/SignInDialog.vue'
import { useAuth } from '../composables/useAuth.ts'
import { useWheel } from '../composables/useWheel.ts'
import { selectedDrill } from '../composables/selectedDrill.ts'

const props = defineProps<{ drill: Drill }>()

const router = useRouter()
const { user, authReady } = useAuth()

selectedDrill.value = props.drill

const { isConfigured, connectedDevices, settingsOpen } = useWheel()
const needsDevices = computed(() => user.value !== null && connectedDevices.value.length > 0 && !isConfigured.value)
watch(needsDevices, (needed) => { if (needed) settingsOpen.value = true }, { immediate: true })
watch(settingsOpen, (open) => { if (!open && needsDevices.value) router.push('/') })
onUnmounted(() => { settingsOpen.value = false })
</script>

<template>
  <DrillScreen :key="drill.id" :drill="drill" />
  <SignInDialog v-if="authReady && !user" :drill-name="drill.name" @cancel="router.push('/')" />
</template>
