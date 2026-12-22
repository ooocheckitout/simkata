<script setup lang="ts">
import { computed } from 'vue'
import type { Drill } from './index.ts'
import { formatScore, scoreOf, useRuns } from '../../composables/useRuns.ts'

const props = defineProps<{ drill: Drill }>()
defineEmits<{ again: [] }>()

const { runsOnCurrentWheel } = useRuns()

const recentRuns = computed(() => runsOnCurrentWheel(props.drill).slice(-10))
const recentScores = computed(() => recentRuns.value.map((run) => scoreOf(props.drill.scoring, run)))
const highestRecentScore = computed(() => Math.max(1, ...recentScores.value))

const clockTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div class="flex w-full max-w-[880px] flex-col gap-6 short:gap-4">
    <div class="flex flex-wrap justify-center gap-3">
      <button type="button" class="min-h-12 cursor-pointer rounded-[10px] bg-accent px-6 font-medium text-[#1A0E05] hover:bg-[#FF8F3D]" @click="$emit('again')">
        Run again
      </button>
      <RouterLink to="/" class="flex min-h-12 items-center rounded-[10px] border border-line px-6 hover:border-ink">All drills</RouterLink>
    </div>
    <section class="grid gap-6 rounded-2xl border border-line bg-panel p-6 sm:grid-cols-2 short:p-4">
      <div class="flex flex-col gap-4 short:max-sm:hidden">
        <div class="flex items-baseline justify-between">
          <h2 class="font-display text-xl font-semibold">{{ recentRuns.length > 1 ? `Last ${recentRuns.length} runs` : 'Last run' }}</h2>
          <span class="text-[13px] text-muted">{{ drill.scoring.caption }}</span>
        </div>
        <div class="flex h-32 items-end gap-2" role="img" :aria-label="`Last ${recentRuns.length} results: ${recentScores.map((score) => formatScore(drill.scoring, score)).join(', ')}`">
          <div
            v-for="(run, index) in recentRuns"
            :key="run.at"
            class="min-h-1 flex-1 rounded"
            :class="index === recentRuns.length - 1 ? 'bg-accent' : 'bg-line'"
            :style="{ height: `${(recentScores[index] / highestRecentScore) * 100}%` }"
          ></div>
        </div>
      </div>
      <ol class="flex flex-col text-[15px]">
        <li v-for="(run, index) in recentRuns.slice(-4).reverse()" :key="run.at" class="flex justify-between border-[#23272D] py-2.5 not-last:border-b">
          <span :class="index === 0 ? '' : 'text-soft'">{{ index === 0 ? 'Just now' : clockTime(run.at) }}</span>
          <span class="font-mono" :class="index === 0 ? 'text-accent' : ''">{{ formatScore(drill.scoring, scoreOf(drill.scoring, run)) }}</span>
        </li>
      </ol>
    </section>
  </div>
</template>
