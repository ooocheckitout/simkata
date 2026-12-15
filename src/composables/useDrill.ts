import { computed, ref, watch } from 'vue'
import { useAuth } from './useAuth.ts'
import { degreesOf, useWheel, type Wheel } from './useWheel.ts'
import { isBetter, useRuns, type Scoring, type Trace } from './useRuns.ts'
import { useFfb } from './useFfb.ts'

export const LOCK_THRESHOLD = 0.97
const HOLD_BEFORE_COUNTDOWN_MS = 500
const COUNTDOWN_MS = 3000
const START_BUZZ_MS = 80

export type LockSide = -1 | 0 | 1

export interface Step {
  degrees: number
  holdMs: number
}

export interface Attempt {
  phase: 'ready' | 'countdown' | 'running' | 'result'
  startPose: number | null
  startedAt: number
  splits: number[]
  mark: number | null
  plan: Step[]
}

export interface DrillRules {
  plan(wheel: Wheel): Step[]
  startPose(wheel: Wheel): number | null
  run(attempt: Attempt, wheel: Wheel, now: number): Attempt
  score(attempt: Attempt): number
}

const FRESH_ATTEMPT: Attempt = { phase: 'ready', startPose: null, startedAt: 0, splits: [], mark: null, plan: [] }

const sumOf = (splits: number[]) => splits.reduce((sum, split) => sum + split, 0)
const totalTime = (attempt: Attempt) => Math.round(sumOf(attempt.splits))

function split(attempt: Attempt, now: number, count: number): Attempt {
  const splits = [...attempt.splits, now - attempt.startedAt - sumOf(attempt.splits)]
  return { ...attempt, splits, mark: null, phase: splits.length === count ? 'result' : 'running' }
}

export const LOCK_PASSES = 5

export function lockSideOf(steering: number): LockSide {
  if (steering <= -LOCK_THRESHOLD) return -1
  if (steering >= LOCK_THRESHOLD) return 1
  return 0
}

export const targetLockOf = (attempt: Attempt) =>
  ((attempt.splits.length % 2 === 0 ? -1 : 1) * (attempt.startPose ?? 0)) as LockSide

export const LOCK_TO_LOCK: DrillRules = {
  plan: () => [],
  startPose: (wheel) => lockSideOf(wheel.steering) || null,
  run(attempt, wheel, now) {
    return lockSideOf(wheel.steering) === targetLockOf(attempt) ? split(attempt, now, LOCK_PASSES) : attempt
  },
  score: totalTime,
}

export const SIDE_DEGREES = 360
export const ZONE_DEGREES = 10
const SETTLE_MS = 300
const SIDE_SWINGS = 5

const isCentered = (wheel: Wheel) => Math.abs(degreesOf(wheel)) <= ZONE_DEGREES
const settleAt = (degrees: number): Step => ({ degrees, holdMs: SETTLE_MS })
export const stepOf = (attempt: Attempt) => attempt.plan[attempt.splits.length]

function holdSteps(attempt: Attempt, wheel: Wheel, now: number): Attempt {
  if (Math.abs(degreesOf(wheel) - stepOf(attempt).degrees) > ZONE_DEGREES) return attempt.mark === null ? attempt : { ...attempt, mark: null }
  if (attempt.mark === null) return { ...attempt, mark: now }
  if (now - attempt.mark < stepOf(attempt).holdMs) return attempt
  return split(attempt, now, attempt.plan.length)
}

export const SIDE_TO_SIDE: DrillRules = {
  plan: () => Array.from({ length: SIDE_SWINGS }, (_, swing) => [settleAt(swing % 2 ? -SIDE_DEGREES : SIDE_DEGREES), settleAt(0)]).flat(),
  startPose: (wheel) => (isCentered(wheel) ? 0 : null),
  run: holdSteps,
  score: totalTime,
}

export const CATCHES = 7
const CATCH_LOCK_TOTAL = 3.5
const CATCH_HOLD_BASE_MS = 200
const CATCH_HOLD_MS_PER_DEGREE = 2.5

function randomSplit(count: number, total: number, min: number, max: number) {
  const parts = Array.from({ length: count }, () => total / count)
  for (let move = 0; move < count * 4; move++) {
    const from = Math.floor(Math.random() * count)
    const to = Math.floor(Math.random() * count)
    const amount = Math.random() * Math.min(parts[from] - min, max - parts[to])
    parts[from] -= amount
    parts[to] += amount
  }
  return parts
}

export const CATCH: DrillRules = {
  plan(wheel) {
    const nearest = 2 * ZONE_DEGREES
    const farthest = wheel.rotation / 2 - ZONE_DEGREES
    return randomSplit(CATCHES, CATCH_LOCK_TOTAL, 0, 1).flatMap((reach) => {
      const degrees = Math.round(nearest + reach * (farthest - nearest))
      return [{ degrees: (Math.random() < 0.5 ? -1 : 1) * degrees, holdMs: CATCH_HOLD_BASE_MS + degrees * CATCH_HOLD_MS_PER_DEGREE }, settleAt(0)]
    })
  },
  startPose: (wheel) => (isCentered(wheel) ? 0 : null),
  run: holdSteps,
  score: totalTime,
}

export const TRACKING_MS = 20_000
export const TRACKING_TOLERANCE_DEGREES = 10
const TRACKING_POINTS_PER_SECOND = 100

export const trackingTargetAt = (ms: number, wheel: Wheel) => {
  const s = ms / 1000
  const degrees = 150 * Math.sin((2 * Math.PI * s) / 9) + 70 * Math.sin((2 * Math.PI * s) / 4.3) + 27 * Math.sin((2 * Math.PI * s) / 2.1)
  const reach = wheel.rotation / 2 - 2 * TRACKING_TOLERANCE_DEGREES
  return Math.max(-reach, Math.min(reach, degrees))
}

export const isOnTrack = (wheel: Wheel, ms: number) => Math.abs(degreesOf(wheel) - trackingTargetAt(ms, wheel)) <= TRACKING_TOLERANCE_DEGREES

export const TRACKING: DrillRules = {
  plan: () => [],
  startPose: (wheel) => (isCentered(wheel) ? 0 : null),
  run(attempt, wheel, now) {
    const elapsed = Math.min(now - attempt.startedAt, TRACKING_MS)
    const frameMs = attempt.startedAt + elapsed - (attempt.mark ?? attempt.startedAt)
    const onTrackMs = (attempt.splits[0] ?? 0) + (isOnTrack(wheel, elapsed) ? frameMs : 0)
    return { ...attempt, splits: [onTrackMs], mark: now, phase: elapsed === TRACKING_MS ? 'result' : 'running' }
  },
  score: (attempt) => Math.round(((attempt.splits[0] ?? 0) * TRACKING_POINTS_PER_SECOND) / 1000),
}

function advanceAttempt(attempt: Attempt, rules: DrillRules, wheel: Wheel, now: number): Attempt {
  switch (attempt.phase) {
    case 'ready':
    case 'countdown': {
      const pose = rules.startPose(wheel)
      if (pose !== attempt.startPose) return { ...FRESH_ATTEMPT, startPose: pose, startedAt: now }
      if (pose === null) return attempt
      const heldMs = now - attempt.startedAt
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS + COUNTDOWN_MS) return { ...FRESH_ATTEMPT, phase: 'running', startPose: pose, startedAt: now, plan: rules.plan(wheel) }
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS) return { ...attempt, phase: 'countdown' }
      return attempt
    }

    case 'running':
      return rules.run(attempt, wheel, now)

    case 'result':
      return attempt
  }
}

export function useDrill(drill: { id: string; rules: DrillRules; scoring: Scoring }) {
  const { wheel, frameTime } = useWheel()
  const { user } = useAuth()
  const { bestOnCurrentWheel, saveRun } = useRuns()
  const { vibrate } = useFfb()

  const attempt = ref<Attempt>(FRESH_ATTEMPT)
  const isNewBest = ref(false)
  let trace: Trace = { t: [], x: [] }

  const msSinceStart = computed(() => Math.max(0, frameTime.value - attempt.value.startedAt))
  const countdownDigit = computed(() => Math.ceil((HOLD_BEFORE_COUNTDOWN_MS + COUNTDOWN_MS - msSinceStart.value) / 1000))

  function reset() {
    attempt.value = FRESH_ATTEMPT
    isNewBest.value = false
  }

  watch([() => wheel.value?.key, user], reset)

  watch(frameTime, (now) => {
    if (!wheel.value || !user.value) return
    const next = advanceAttempt(attempt.value, drill.rules, wheel.value, now)
    if (next.phase === 'running' && attempt.value.phase !== 'running') {
      trace = { t: [], x: [] }
      vibrate(START_BUZZ_MS)
    }
    if (next.phase === 'running' || attempt.value.phase === 'running') {
      trace.t.push(Math.round(now - next.startedAt))
      trace.x.push(Math.round(wheel.value.steering * 32767))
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
