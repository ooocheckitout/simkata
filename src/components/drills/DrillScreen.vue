<script setup lang="ts">
import { computed } from 'vue'
import type { Drill } from './index.ts'
import DrillResult from './DrillResult.vue'
import RestartIcon from '../icons/RestartIcon.vue'
import { useDrill } from '../../composables/useDrill.ts'
import { useWheel } from '../../composables/useWheel.ts'
import { TIME } from '../../composables/useRuns.ts'

const props = defineProps<{ drill: Drill }>()

const { wheel } = useWheel()
const { attempt, isNewBest, reset, msSinceStart, countdownDigit } = useDrill(props.drill)

const shownScore = computed(() =>
  attempt.value.phase === 'running' && props.drill.scoring === TIME ? msSinceStart.value : props.drill.rules.score(attempt.value),
)

const centered = computed(() => props.drill.start === 'lights' && attempt.value.phase !== 'result')

const eyebrow = computed(() => {
  if (props.drill.start === 'lights' && attempt.value.phase !== 'result') return ''
  switch (attempt.value.phase) {
    case 'ready':
    case 'falseStart': return ''
    case 'countdown': return props.drill.hold
    case 'running': return props.drill.progress(attempt.value, msSinceStart.value)
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})
</script>

<template>
  <Teleport defer to="#header-center">
    <span class="font-mono text-sm tracking-[0.08em] text-accent">{{ drill.name.toUpperCase() }}</span>
  </Teleport>
  <Teleport defer to="#header-actions">
    <button
      type="button"
      class="flex cursor-pointer items-center gap-2 rounded-full border border-line py-2 pr-3 pl-3 text-sm text-soft hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-accent sm:pr-3.5"
      aria-label="Restart"
      @click="reset"
    >
      <RestartIcon class="size-4" />
      <span class="hidden sm:inline">Restart</span>
    </button>
  </Teleport>
  <main class="min-h-0 flex-1 gap-10 px-5 py-4 sm:px-10 short:gap-4 short:py-2" :class="centered ? 'grid grid-rows-[1fr_auto_1fr] justify-items-center' : 'flex flex-col items-center justify-center'">
    <div class="flex w-full shrink-0 flex-col gap-2 self-end text-center" :class="{ 'h-[150px] sm:h-[188px] short:h-24': !centered }">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="attempt.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] short:text-[40px] leading-[1.05] font-semibold tracking-[-0.03em]">{{ drill.prompt }}</h1>
        <h1 v-else-if="attempt.phase === 'falseStart'" class="w-full font-display text-[44px] sm:text-[56px] short:text-[40px] leading-[1.05] font-semibold tracking-[-0.03em] text-[#ff3b2f]">False start</h1>
        <h1 v-else-if="drill.start === 'lights' && attempt.phase !== 'result'" class="w-full font-display text-[44px] sm:text-[56px] short:text-[40px] leading-[1.05] font-semibold tracking-[-0.03em]">{{ attempt.phase === 'running' ? drill.progress(attempt, msSinceStart) : drill.hold }}</h1>
        <h1 v-else-if="attempt.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px] short:text-[72px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px] short:text-[72px]">
          {{ drill.scoring.value(shownScore) }}<span class="text-[32px] text-muted sm:text-[56px] short:text-[32px]">{{ ` ${drill.scoring.unit}` }}</span>
        </h1>
      </div>
    </div>

    <DrillResult v-if="attempt.phase === 'result'" :drill="drill" @again="reset" />

    <div v-else :class="centered ? 'contents' : 'flex min-h-0 w-full max-w-[880px] flex-col gap-3 has-[.board]:max-w-[1280px] has-[.board]:flex-1'">
      <component :is="drill.bar" v-if="wheel" :attempt="attempt" :wheel="wheel" :ms="msSinceStart" />
      <div v-else class="h-14 rounded-xl border border-line bg-panel opacity-40"></div>
    </div>
  </main>
</template>
