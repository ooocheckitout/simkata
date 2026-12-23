<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { isFullyMapped, useWheel, type Role, type Wheel } from '../composables/useWheel.ts'

const props = defineProps<{ wheel: Wheel }>()
const emit = defineEmits<{ close: [] }>()

const { setRotation, reassigning, reassign } = useWheel()

const CONTROLS: { role: Role; name: string; instruction: string }[] = [
  { role: 'steering', name: 'Steering', instruction: 'Turn right' },
  { role: 'throttle', name: 'Throttle', instruction: 'Press and release' },
  { role: 'brake', name: 'Brake', instruction: 'Press and release' },
]
const percentOfTravel = (role: Role) => (role === 'steering' ? (props.wheel.steering + 1) * 50 : props.wheel[role] * 100)
const statusOf = (role: Role, instruction: string) => {
  if (reassigning.value === role) return instruction
  const binding = props.wheel.mapping[role]
  return binding ? `Axis ${binding.axis}` : 'Not assigned'
}
onUnmounted(() => reassign(null))
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
onMounted(() => dialog.value!.showModal())

const rotation = ref(String(props.wheel.rotation))
watch(rotation, (typed) => {
  const degrees = Number.parseInt(typed, 10)
  if (Number.isFinite(degrees)) setRotation(props.wheel.key, degrees)
})
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="settings-title"
    class="m-auto w-[calc(100%-2rem)] max-w-[460px] rounded-2xl border border-line bg-panel p-8 text-ink backdrop:bg-black/70"
    closedby="any"
    @close="emit('close')"
  >
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ isFullyMapped(wheel) ? 'SETTINGS' : 'ASSIGN YOUR PEDALS' }}</div>
        <h2 id="settings-title" class="font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{{ wheel.name }}</h2>
      </div>

      <ul class="flex flex-col gap-4" aria-label="Controls">
        <li v-for="control in CONTROLS" :key="control.role" class="flex flex-col gap-2">
          <div class="flex items-center justify-between gap-4">
            <span class="font-medium">{{ control.name }}</span>
            <span class="flex items-center gap-3">
              <span class="text-sm" :class="wheel.mapping[control.role] && reassigning !== control.role ? 'font-mono text-muted' : 'text-accent'" role="status">{{ statusOf(control.role, control.instruction) }}</span>
              <button
                type="button"
                class="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-sm text-soft hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                :aria-label="`${reassigning === control.role ? 'Cancel' : 'Reassign'} ${control.name}`"
                @click="reassign(reassigning === control.role ? null : control.role)"
              >{{ reassigning === control.role ? 'Cancel' : 'Reassign' }}</button>
            </span>
          </div>
          <div class="relative h-2 rounded-full bg-[#111316]">
            <span v-if="control.role === 'steering'" class="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-accent" :style="{ left: `${percentOfTravel(control.role)}%` }"></span>
            <span v-else class="absolute inset-y-0 left-0 rounded-full bg-accent" :style="{ width: `${percentOfTravel(control.role)}%` }"></span>
          </div>
        </li>
      </ul>

      <div class="flex flex-col gap-3">
        <label class="flex items-center justify-between gap-4">
          <span class="font-medium">Rotation</span>
          <span class="flex items-center gap-2">
            <input
              v-model="rotation"
              type="text"
              inputmode="numeric"
              class="min-h-12 w-28 rounded-[10px] border border-line bg-bg px-4 text-right font-mono text-lg focus-visible:outline-2 focus-visible:outline-accent"
            />
            <span class="w-3 font-mono text-lg text-muted">°</span>
          </span>
        </label>
      </div>
      <p class="text-center text-[15px] text-soft">Match your wheel software.</p>

      <form method="dialog">
        <button class="w-full min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]">
          Done
        </button>
      </form>
    </div>
  </dialog>
</template>
