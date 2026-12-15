<script setup lang="ts">
import { onMounted, ref, useTemplateRef, watch } from 'vue'
import { degreesOf, useWheel, type Wheel } from '../composables/useWheel.ts'

const props = defineProps<{ wheel: Wheel }>()
const emit = defineEmits<{ close: [] }>()

const { setRotation } = useWheel()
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
        <div class="font-mono text-sm tracking-[0.08em] text-accent">SETTINGS</div>
        <h2 id="settings-title" class="font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{{ wheel.name }}</h2>
      </div>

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
        <div class="flex items-center justify-between gap-4" role="status">
          <span class="font-medium">Wheel angle</span>
          <span class="flex items-center gap-2">
            <span class="w-28 px-4 text-right font-mono text-lg tabular-nums">{{ Math.round(degreesOf(wheel)) }}</span>
            <span class="w-3 font-mono text-lg text-muted">°</span>
          </span>
        </div>
      </div>
      <p class="text-[15px] text-soft">Match your wheel software. One full turn reads 360°.</p>

      <form method="dialog">
        <button class="w-full min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]">
          Done
        </button>
      </form>
    </div>
  </dialog>
</template>
