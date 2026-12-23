import { computed, ref, watch } from 'vue'
import { useAuth } from './useAuth.ts'
import { isFullyMapped, useWheel, type Wheel } from './useWheel.ts'
import { isBetter, useRuns, type Scoring, type Trace } from './useRuns.ts'
import { useFfb } from './useFfb.ts'

export const HOLD_BEFORE_COUNTDOWN_MS = 500
export const COUNTDOWN_MS = 3000
const START_BUZZ_MS = 80

export interface Step {
  degrees: number
  holdMs: number
}

export interface Attempt {
  phase: 'ready' | 'countdown' | 'falseStart' | 'running' | 'result'
  startPose: number | null
  startedAt: number
  countdownMs: number
  splits: number[]
  mark: number | null
  plan: Step[]
}

export interface DrillRules {
  plan(wheel: Wheel): Step[]
  startPose(wheel: Wheel): number | null
  countdownMs(): number
  falseStart(wheel: Wheel): boolean
  run(attempt: Attempt, wheel: Wheel, now: number): Attempt
  score(attempt: Attempt): number
}

type DrillTag = 'Steering' | 'Throttle' | 'Brake' | 'Reaction'

export interface DrillSpec {
  id: string
  name: string
  tags: DrillTag[]
  icon: string
  blurb: string
  prompt: string
  hold: string
  progress: (attempt: Attempt, ms: number) => string
  rules: DrillRules
  scoring: Scoring
}

const FRESH_ATTEMPT: Attempt = { phase: 'ready', startPose: null, startedAt: 0, countdownMs: COUNTDOWN_MS, splits: [], mark: null, plan: [] }

const sumOf = (splits: number[]) => splits.reduce((sum, split) => sum + split, 0)
export const totalTime = (attempt: Attempt) => Math.round(sumOf(attempt.splits))

export function split(attempt: Attempt, now: number, count: number): Attempt {
  const splits = [...attempt.splits, now - attempt.startedAt - sumOf(attempt.splits)]
  return { ...attempt, splits, mark: null, phase: splits.length === count ? 'result' : 'running' }
}

function advanceAttempt(attempt: Attempt, rules: DrillRules, wheel: Wheel, now: number): Attempt {
  switch (attempt.phase) {
    case 'ready':
    case 'countdown': {
      const pose = rules.startPose(wheel)
      if (pose === null) return FRESH_ATTEMPT
      if (pose !== attempt.startPose) return { ...FRESH_ATTEMPT, startPose: pose, startedAt: now, countdownMs: rules.countdownMs() }
      if (rules.falseStart(wheel)) return { ...attempt, phase: 'falseStart' }
      const heldMs = now - attempt.startedAt
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS + attempt.countdownMs) return { ...FRESH_ATTEMPT, phase: 'running', startPose: pose, startedAt: now, plan: rules.plan(wheel) }
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS) return { ...attempt, phase: 'countdown' }
      return attempt
    }

    case 'falseStart': {
      if (rules.falseStart(wheel)) return attempt
      const pose = rules.startPose(wheel)
      if (pose === null) return FRESH_ATTEMPT
      return { ...FRESH_ATTEMPT, phase: 'countdown', startPose: pose, startedAt: now - HOLD_BEFORE_COUNTDOWN_MS, countdownMs: rules.countdownMs() }
    }

    case 'running':
      return rules.run(attempt, wheel, now)

    case 'result':
      return attempt
  }
}

export function useDrill(drill: DrillSpec) {
  const { wheel, frameTime, settingsOpen } = useWheel()
  const { user } = useAuth()
  const { bestOnCurrentWheel, saveRun } = useRuns()
  const { vibrate } = useFfb()

  const attempt = ref<Attempt>(FRESH_ATTEMPT)
  const isNewBest = ref(false)
  let trace: Trace = { t: [], x: [], throttle: [] }

  const msSinceStart = computed(() => Math.max(0, frameTime.value - attempt.value.startedAt))
  const countdownDigit = computed(() => Math.ceil((HOLD_BEFORE_COUNTDOWN_MS + attempt.value.countdownMs - msSinceStart.value) / 1000))

  function reset() {
    attempt.value = FRESH_ATTEMPT
    isNewBest.value = false
  }

  watch([() => wheel.value?.key, user, settingsOpen], reset)

  watch(frameTime, (now) => {
    if (!wheel.value || !isFullyMapped(wheel.value) || settingsOpen.value || !user.value) return
    const next = advanceAttempt(attempt.value, drill.rules, wheel.value, now)
    if (next.phase === 'running' && attempt.value.phase !== 'running') {
      trace = { t: [], x: [], throttle: [] }
      vibrate(START_BUZZ_MS)
    }
    if (next.phase === 'running' || attempt.value.phase === 'running') {
      trace.t.push(Math.round(now - next.startedAt))
      trace.x.push(Math.round(wheel.value.steering * 32767))
      trace.throttle.push(Math.round(wheel.value.throttle * 10000))
    }
    if (attempt.value.phase === 'running' && next.phase === 'result') {
      const previousBest = bestOnCurrentWheel(drill)
      const score = drill.rules.score(next)
      saveRun(drill, { ms: now - next.startedAt, score, splits: next.splits }, trace)
      isNewBest.value = previousBest === undefined || isBetter(drill.scoring, score, previousBest)
    }
    attempt.value = next
  })

  return { attempt, isNewBest, reset, msSinceStart, countdownDigit }
}
