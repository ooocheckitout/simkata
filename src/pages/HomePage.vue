<script setup lang="ts">
import { useRouter } from 'vue-router'
import { DRILLS } from '../components/drills/index.ts'
import Leaderboard from '../components/Leaderboard.vue'
import PlayIcon from '../components/icons/PlayIcon.vue'
import { formatScore, useRuns } from '../composables/useRuns.ts'
import type { Drill } from '../components/drills/index.ts'
import { useFfb } from '../composables/useFfb.ts'
import { selectedDrill as selected } from '../composables/selectedDrill.ts'

const router = useRouter()
const { runsOnCurrentWheel, bestOnCurrentWheel } = useRuns()
const { enable: enableFfb } = useFfb()

async function start() {
  await enableFfb()
  router.push(`/drills/${selected.value.id}`)
}

function bestLabel(drill: Drill) {
  const best = bestOnCurrentWheel(drill)
  return best === undefined ? '—' : formatScore(drill.scoring, best)
}
</script>

<template>
  <main class="mx-auto grid w-full max-w-[1280px] flex-1 grid-cols-1 items-start gap-8 px-5 pt-4 pb-4 sm:px-10 short:pt-1 short:pb-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10 fit:min-h-0 fit:grid-rows-[minmax(0,1fr)] fit:items-stretch">
    <section class="flex min-h-0 flex-col gap-4" aria-labelledby="drills-title">
      <h1 id="drills-title" class="flex h-12 shrink-0 items-center font-display text-[32px] font-semibold tracking-tight">Drills</h1>
      <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-panel">
        <div class="grid grid-cols-[1fr_96px] gap-4 border-b border-line px-4 py-3 sm:grid-cols-[1fr_56px_110px] sm:px-6 font-mono text-xs tracking-[0.08em] text-muted">
          <span>NAME</span>
          <span class="hidden text-right sm:inline">RUNS</span>
          <span class="text-right">YOUR BEST</span>
        </div>
        <ul class="overflow-y-auto">
          <li v-for="drill in DRILLS" :key="drill.id" class="not-last:border-b not-last:border-[#23272D]">
            <button
              type="button"
              class="relative grid w-full cursor-pointer grid-cols-[1fr_96px] items-center gap-4 px-4 py-1.5 sm:grid-cols-[1fr_56px_110px] sm:px-6 text-left hover:bg-white/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              :class="drill.id === selected.id ? 'bg-accent/10' : ''"
              :aria-pressed="drill.id === selected.id"
              @click="selected = drill"
            >
              <span v-if="drill.id === selected.id" class="absolute inset-y-0 left-0 w-1 bg-accent"></span>
              <span class="flex min-w-0 items-center gap-4">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#111316]">
                  <img :src="drill.icon" alt="" class="size-7" />
                </span>
                <span class="truncate font-medium">{{ drill.name }}</span>
              </span>
              <span class="hidden text-right font-mono text-soft sm:inline">{{ runsOnCurrentWheel(drill).length }}</span>
              <span class="text-right font-mono">{{ bestLabel(drill) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </section>

    <section class="flex min-h-0 flex-col gap-4" aria-labelledby="drill-title">
      <div class="flex h-12 shrink-0 items-center justify-between gap-4">
        <h2 id="drill-title" class="truncate font-display text-[32px] font-semibold tracking-tight">{{ selected.name }}</h2>
        <button
          type="button"
          class="flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]"
          @click="start"
        >
          <PlayIcon class="size-3.5" />
          Start
        </button>
      </div>
      <div class="flex shrink-0 flex-col gap-4 rounded-xl border border-line bg-panel p-4 sm:px-6">
        <component :is="selected.demo" class="border-b border-[#23272D] pb-4" />
        <div class="flex flex-col items-start gap-2">
          <p class="leading-relaxed text-soft">{{ selected.blurb }}</p>
          <ul class="flex flex-wrap gap-2" aria-label="Tags">
            <li v-for="tag in selected.tags" :key="tag" class="rounded-full border border-line px-2.5 py-0.5 font-mono text-xs text-muted">{{ tag }}</li>
          </ul>
        </div>
      </div>
      <Leaderboard :key="selected.id" :drill="selected" />
    </section>
  </main>
</template>
