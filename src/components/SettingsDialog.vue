<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import { MIN_ROTATION, useWheel, type Role, type Slot } from '../composables/useWheel.ts'

const emit = defineEmits<{ close: [] }>()

const { inputs, bindings, connectedDevices, selectedDevices, selectDevice, suggestedRotation, confirmRotation, reassigning, reassign } = useWheel()

type Control = { role: Role; name: string; instruction: string }
const SLOTS: { slot: Slot; name: string; controls: Control[] }[] = [
  { slot: 'steering', name: 'Steering device', controls: [{ role: 'steering', name: 'Steering', instruction: 'Turn right' }] },
  {
    slot: 'pedals',
    name: 'Pedals device',
    controls: [
      { role: 'throttle', name: 'Throttle', instruction: 'Press and release' },
      { role: 'brake', name: 'Brake', instruction: 'Press and release' },
    ],
  },
]

const isConnected = (key: string) => connectedDevices.value.some((device) => device.key === key)

function optionsFor(slot: Slot) {
  const selected = selectedDevices.value[slot]
  const connected = connectedDevices.value.map((device) => ({ device, label: device.name }))
  return selected && !isConnected(selected.key) ? [...connected, { device: selected, label: `${selected.name} · not connected` }] : connected
}

function choose(slot: Slot, event: Event) {
  const { value } = event.target as HTMLSelectElement
  selectDevice(slot, optionsFor(slot).find(({ device }) => device.key === value)!.device)
}

function canReassign(slot: Slot) {
  const selected = selectedDevices.value[slot]
  return selected !== null && isConnected(selected.key)
}

function statusOf({ role, instruction }: Control) {
  if (reassigning.value === role) return instruction
  const binding = bindings.value[role]
  return binding ? `Axis ${binding.axis}` : 'Not assigned'
}

const percentOfTravel = (role: Role) => (inputs.value[role] ?? 0) * 100

onUnmounted(() => reassign(null))
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
onMounted(() => dialog.value!.showModal())

const steeringKey = computed(() => selectedDevices.value.steering?.key)
const rotation = ref<number | ''>('')
watch(steeringKey, () => { rotation.value = suggestedRotation.value }, { immediate: true })

function saveRotation() {
  if (steeringKey.value) confirmRotation(steeringKey.value, Number(rotation.value))
}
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
        <h2 id="settings-title" class="font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">Devices</h2>
        <p class="text-[15px] text-soft">Device missing? Press a button or move it.</p>
      </div>

      <section v-for="{ slot, name, controls } in SLOTS" :key="slot" class="flex flex-col gap-4" :aria-label="name">
        <label class="flex flex-col gap-2">
          <span class="font-medium">{{ name }}</span>
          <select
            :value="selectedDevices[slot]?.key ?? ''"
            class="min-h-12 w-full cursor-pointer rounded-[10px] border border-line bg-bg px-4 focus-visible:outline-2 focus-visible:outline-accent"
            @change="choose(slot, $event)"
          >
            <option value="" disabled>Choose a device</option>
            <option v-for="{ device, label } in optionsFor(slot)" :key="device.key" :value="device.key">{{ label }}</option>
          </select>
        </label>

        <div class="flex flex-col gap-4" :class="{ 'opacity-40': !selectedDevices[slot] }" :inert="!selectedDevices[slot]">
          <ul class="flex flex-col gap-4" :aria-label="`${name} controls`">
            <li v-for="control in controls" :key="control.role" class="flex flex-col gap-2">
              <div class="flex items-center justify-between gap-4">
                <span>{{ control.name }}</span>
                <span class="flex items-center gap-3">
                  <span class="text-sm" :class="bindings[control.role] && reassigning !== control.role ? 'font-mono text-muted' : 'text-accent'" role="status">{{ statusOf(control) }}</span>
                  <button
                    type="button"
                    class="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-sm text-soft enabled:hover:border-ink enabled:hover:text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-default disabled:opacity-40"
                    :disabled="!canReassign(slot)"
                    :aria-label="`${reassigning === control.role ? 'Cancel' : 'Assign'} ${control.name}`"
                    @click="reassign(reassigning === control.role ? null : control.role)"
                  >{{ reassigning === control.role ? 'Cancel' : 'Assign' }}</button>
                </span>
              </div>
              <div class="relative h-2 rounded-full bg-[#111316]">
                <span v-if="control.role === 'steering' && inputs.steering !== null" class="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-accent" :style="{ left: `${percentOfTravel(control.role)}%` }"></span>
                <span v-else-if="control.role !== 'steering'" class="absolute inset-y-0 left-0 rounded-full bg-accent" :style="{ width: `${percentOfTravel(control.role)}%` }"></span>
              </div>
            </li>
          </ul>

          <label v-if="slot === 'steering' && steeringKey" class="flex items-center justify-between gap-4">
            <span class="flex flex-col">
              <span>Rotation</span>
              <span class="text-sm" :class="Number(rotation) < MIN_ROTATION ? 'text-accent' : 'text-soft'">{{ MIN_ROTATION }}° or more</span>
            </span>
            <span class="flex items-center gap-2">
              <input
                v-model="rotation"
                form="devices"
                type="number"
                step="any"
                required
                :min="MIN_ROTATION"
                @invalid.prevent="($event.target as HTMLInputElement).focus()"
                class="min-h-12 w-28 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none rounded-[10px] border border-line bg-bg px-4 text-right font-mono text-lg focus-visible:outline-2 focus-visible:outline-accent"
              />
              <span class="w-3 font-mono text-lg text-muted">°</span>
            </span>
          </label>
          <p v-if="slot === 'steering' && steeringKey" class="rounded-[10px] bg-accent/10 px-4 py-3 text-sm text-accent">Must match the rotation in your wheel software.</p>
        </div>
      </section>

      <form id="devices" method="dialog" @submit="saveRotation">
        <button class="w-full min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]">
          Done
        </button>
      </form>
    </div>
  </dialog>
</template>
