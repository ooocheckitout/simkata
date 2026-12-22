<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { Drill } from '../components/drills/index.ts'
import DrillScreen from '../components/drills/DrillScreen.vue'
import UnsupportedWheel from '../components/UnsupportedWheel.vue'
import SignInDialog from '../components/SignInDialog.vue'
import { useWheel } from '../composables/useWheel.ts'
import { useAuth } from '../composables/useAuth.ts'
import { selectedDrill } from '../composables/selectedDrill.ts'

const props = defineProps<{ drill: Drill }>()

const router = useRouter()
const { wheel, unsupportedPad } = useWheel()
const { user, authReady } = useAuth()

selectedDrill.value = props.drill
</script>

<template>
  <UnsupportedWheel v-if="!wheel && unsupportedPad" :name="unsupportedPad.name" :wheel-key="unsupportedPad.key" />
  <DrillScreen v-else :key="drill.id" :drill="drill" />
  <SignInDialog v-if="authReady && !user" :drill-name="drill.name" @cancel="router.push('/')" />
</template>
