<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { DRILLS, drillById } from '../components/drills/index.ts'
import Leaderboard from '../components/Leaderboard.vue'
import SignInDialog from '../components/SignInDialog.vue'
import { toSeconds, useRuns } from '../composables/useRuns.ts'
import { useAuth } from '../composables/useAuth.ts'

const { runsOnCurrentWheel, bestOnCurrentWheel } = useRuns()
const { user } = useAuth()
const router = useRouter()

const selectedId = ref(DRILLS[0].id)
const selected = computed(() => drillById(selectedId.value)!)
const signInDialogOpen = ref(false)

function bestLabel(drillId: string) {
  const best = bestOnCurrentWheel(drillId)
  return best === undefined ? '—' : `${toSeconds(best)} s`
}

const openSelectedDrill = () => router.push(`/drills/${selected.value.id}`)

function startSelectedDrill() {
  if (user.value) openSelectedDrill()
  else signInDialogOpen.value = true
}

function continueAfterSignIn() {
  signInDialogOpen.value = false
  openSelectedDrill()
}
</script>

<template>
  <main class="mx-auto grid w-full max-w-[1280px] flex-1 items-start gap-10 px-10 pt-6 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <section class="flex flex-col gap-6" aria-labelledby="drills-title">
      <h1 id="drills-title" class="flex h-12 items-center font-display text-[32px] font-semibold tracking-tight">Drills</h1>
      <div class="overflow-hidden rounded-xl border border-line bg-panel">
        <div class="grid grid-cols-[1fr_80px_110px] gap-4 border-b border-line px-6 py-3 font-mono text-xs tracking-[0.08em] text-muted">
          <span>NAME</span>
          <span class="text-right">RUNS</span>
          <span class="text-right">YOUR BEST</span>
        </div>
        <ul>
          <li v-for="drill in DRILLS" :key="drill.id" class="not-last:border-b not-last:border-[#23272D]">
            <button
              type="button"
              class="relative grid w-full cursor-pointer grid-cols-[1fr_80px_110px] items-center gap-4 px-6 py-5 text-left hover:bg-white/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              :class="drill.id === selectedId ? 'bg-accent/10' : ''"
              :aria-pressed="drill.id === selectedId"
              @click="selectedId = drill.id"
            >
              <span v-if="drill.id === selectedId" class="absolute inset-y-0 left-0 w-1 bg-accent"></span>
              <span class="flex min-w-0 items-center gap-4">
                <span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#111316]">
                  <svg width="32" height="32" viewBox="0 0 120 120" aria-hidden="true">
                    <path d="M60 2C67 17 79 21 77 37C85 31 87 23 85 16C98 29 100 48 90 60H30C20 48 22 29 35 16C33 24 37 31 44 36C42 21 52 15 60 2Z" fill="#FF7A1A" />
                    <path d="M60 18C65 29 74 33 72 45C70 52 50 52 48 45C46 36 55 30 60 18Z" fill="#FFC56B" />
                    <circle cx="60" cy="72" r="40" fill="#111316" stroke="#F2F2F0" stroke-width="8" />
                    <circle cx="60" cy="72" r="9" fill="none" stroke="#F2F2F0" stroke-width="6" />
                    <path d="M24 72H51M69 72H96M60 81V108" stroke="#F2F2F0" stroke-width="7" stroke-linecap="round" />
                    <rect x="56" y="30" width="8" height="12" rx="2" fill="#FF7A1A" />
                  </svg>
                </span>
                <span class="truncate font-medium">{{ drill.name }}</span>
              </span>
              <span class="text-right font-mono text-soft">{{ runsOnCurrentWheel(drill.id).length }}</span>
              <span class="text-right font-mono">{{ bestLabel(drill.id) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <section class="flex flex-col gap-6" aria-labelledby="drill-title">
      <div class="flex h-12 items-center justify-between gap-4">
        <h2 id="drill-title" class="truncate font-display text-[32px] font-semibold tracking-tight">{{ selected.name }}</h2>
        <button
          type="button"
          class="flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]"
          @click="startSelectedDrill"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor" /></svg>
          Start
        </button>
      </div>
      <div class="flex flex-col gap-4 rounded-xl border border-line bg-panel p-6">
        <component :is="selected.demo" class="border-b border-[#23272D] pb-5" />
        <p class="text-[17px] leading-relaxed text-soft">{{ selected.blurb }}</p>
        <span class="w-fit rounded-full border border-line px-3 py-1 font-mono text-xs text-muted">{{ selected.passes }} LOCKS</span>
      </div>
      <Leaderboard :key="selected.id" :drill="selected.id" />
    </section>
    <SignInDialog :open="signInDialogOpen" :drill-name="selected.name" cancel-label="Cancel" @close="signInDialogOpen = false" @signed-in="continueAfterSignIn" />
  </main>
</template>
