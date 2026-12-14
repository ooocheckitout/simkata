<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { useAuth } from '../composables/useAuth.ts'

defineProps<{ drillName: string }>()
const emit = defineEmits<{ cancel: [] }>()

const { signIn } = useAuth()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
onMounted(() => dialog.value!.showModal())
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="sign-in-title"
    class="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-2xl border border-line bg-panel p-8 text-ink backdrop:bg-black/70"
    @cancel.prevent="emit('cancel')"
  >
    <div class="flex flex-col gap-6 text-center">
      <div class="flex flex-col gap-2">
        <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ drillName.toUpperCase() }}</div>
        <h2 id="sign-in-title" class="font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">Sign in to start</h2>
        <p class="text-soft">Drills are open to signed-in drivers only.</p>
      </div>
      <div class="flex flex-col gap-3">
        <button type="button" class="min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]" @click="signIn">
          Sign in with Google
        </button>
        <button type="button" class="min-h-12 cursor-pointer rounded-[10px] border border-line px-6 hover:border-ink" @click="emit('cancel')">
          All drills
        </button>
      </div>
    </div>
  </dialog>
</template>
