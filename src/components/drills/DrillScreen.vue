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

const eyebrow = computed(() => {
  switch (attempt.value.phase) {
    case 'ready': return props.drill.name.toUpperCase()
    case 'countdown': return props.drill.hold
    case 'running': return props.drill.progress(attempt.value, msSinceStart.value)
    case 'result': return isNewBest.value ? 'NEW BEST' : 'FINISHED'
  }
})
</script>

<template>
  <Teleport defer to="#header-center">
    <button
      v-if="attempt.phase === 'running'"
      type="button"
      class="flex cursor-pointer items-center gap-2 rounded-full border border-line py-2 pr-3.5 pl-3 text-sm text-soft hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      @click="reset"
    >
      <RestartIcon class="size-4" />
      Restart
    </button>
  </Teleport>
  <main class="flex flex-1 flex-col items-center justify-center gap-10 px-10 py-4">
    <div class="flex h-[150px] w-full shrink-0 flex-col gap-2 text-center sm:h-[188px]">
      <div class="font-mono text-sm tracking-[0.08em] text-accent">{{ eyebrow }}</div>
      <div class="flex flex-1 items-center">
        <h1 v-if="attempt.phase === 'ready'" class="w-full font-display text-[44px] sm:text-[56px] leading-[1.05] font-semibold tracking-[-0.03em]">{{ drill.prompt }}</h1>
        <h1 v-else-if="attempt.phase === 'countdown'" class="w-full font-mono text-[112px] leading-none font-medium text-accent sm:text-[160px]">{{ countdownDigit }}</h1>
        <h1 v-else class="w-full font-mono text-[72px] leading-none font-medium tracking-[-0.04em] tabular-nums sm:text-[160px]">
          {{ drill.scoring.value(shownScore) }}<span class="text-[32px] text-muted sm:text-[56px]">{{ ` ${drill.scoring.unit}` }}</span>
        </h1>
      </div>
    </div>

    <DrillResult v-if="attempt.phase === 'result'" :drill="drill" @again="reset" />

    <div v-else class="flex w-full max-w-[880px] flex-col gap-3">
      <component :is="drill.bar" v-if="wheel" :attempt="attempt" :wheel="wheel" :ms="msSinceStart" />
      <div v-else class="h-14 rounded-xl border border-line bg-panel opacity-40"></div>
    </div>
  </main>
</template>
