<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { DRILLS } from '../components/drills/index.ts'
import Leaderboard from '../components/Leaderboard.vue'
import PlayIcon from '../components/icons/PlayIcon.vue'
import { formatScore, useRuns } from '../composables/useRuns.ts'
import type { Drill } from '../components/drills/index.ts'
import { useFfb } from '../composables/useFfb.ts'

const router = useRouter()
const { runsOnCurrentWheel, bestOnCurrentWheel } = useRuns()
const { enable: enableFfb } = useFfb()
const selected = shallowRef(DRILLS[0])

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
  <main class="mx-auto grid w-full max-w-[1280px] flex-1 grid-cols-1 items-start gap-10 px-5 pt-6 pb-16 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <section class="flex flex-col gap-6" aria-labelledby="drills-title">
      <h1 id="drills-title" class="flex h-12 items-center font-display text-[32px] font-semibold tracking-tight">Drills</h1>
      <div class="overflow-hidden rounded-xl border border-line bg-panel">
        <div class="grid grid-cols-[1fr_96px] gap-4 border-b border-line px-4 py-3 sm:grid-cols-[1fr_56px_110px] sm:px-6 font-mono text-xs tracking-[0.08em] text-muted">
          <span>NAME</span>
          <span class="hidden text-right sm:inline">RUNS</span>
          <span class="text-right">YOUR BEST</span>
        </div>
        <ul>
          <li v-for="drill in DRILLS" :key="drill.id" class="not-last:border-b not-last:border-[#23272D]">
            <button
              type="button"
              class="relative grid w-full cursor-pointer grid-cols-[1fr_96px] items-center gap-4 px-4 py-4 sm:grid-cols-[1fr_56px_110px] sm:px-6 sm:py-5 text-left hover:bg-white/3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              :class="drill.id === selected.id ? 'bg-accent/10' : ''"
              :aria-pressed="drill.id === selected.id"
              @click="selected = drill"
            >
              <span v-if="drill.id === selected.id" class="absolute inset-y-0 left-0 w-1 bg-accent"></span>
              <span class="flex min-w-0 items-center gap-4">
                <span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#111316]">
                  <img :src="drill.icon" alt="" class="size-8" />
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

    <section class="flex flex-col gap-6" aria-labelledby="drill-title">
      <div class="flex h-12 items-center justify-between gap-4">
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
      <div class="flex flex-col gap-4 rounded-xl border border-line bg-panel p-4 sm:p-6">
        <component :is="selected.demo" class="border-b border-[#23272D] pb-5" />
        <div class="grid">
          <p
            v-for="drill in DRILLS"
            :key="drill.id"
            class="col-start-1 row-start-1 text-[17px] leading-relaxed text-soft"
            :class="drill.id === selected.id ? '' : 'invisible'"
          >{{ drill.blurb }}</p>
        </div>
        <span class="w-fit rounded-full border border-line px-3 py-1 font-mono text-xs text-muted">{{ selected.tag }}</span>
      </div>
      <Leaderboard :key="selected.id" :drill="selected" />
    </section>
  </main>
</template>
