import { ref, watch } from 'vue'
import { useAuth } from './useAuth.ts'
import { useWheel } from './useWheel.ts'
import { useRuns, type Trace } from './useRuns.ts'

export const LOCK_THRESHOLD = 0.97
export const HOLD_BEFORE_COUNTDOWN_MS = 500
export const COUNTDOWN_MS = 3000

export type LockSide = -1 | 0 | 1

interface Attempt {
  phase: 'ready' | 'countdown' | 'running' | 'result'
  startLock: LockSide
  startedAt: number
  splits: number[]
}

const FRESH_ATTEMPT: Attempt = { phase: 'ready', startLock: 0, startedAt: 0, splits: [] }

export function lockSideOf(steering: number): LockSide {
  if (steering <= -LOCK_THRESHOLD) return -1
  if (steering >= LOCK_THRESHOLD) return 1
  return 0
}

export const sumOf = (splits: number[]) => splits.reduce((sum, split) => sum + split, 0)

export const targetLockOf = (attempt: Attempt) =>
  (attempt.splits.length % 2 === 0 ? -attempt.startLock : attempt.startLock) as LockSide

function advanceAttempt(attempt: Attempt, passes: number, lock: LockSide, now: number): Attempt {
  switch (attempt.phase) {
    case 'ready':
    case 'countdown': {
      if (lock !== attempt.startLock) return { phase: 'ready', startLock: lock, startedAt: now, splits: [] }
      if (lock === 0) return attempt
      const heldMs = now - attempt.startedAt
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS + COUNTDOWN_MS) return { phase: 'running', startLock: lock, startedAt: now, splits: [] }
      if (heldMs >= HOLD_BEFORE_COUNTDOWN_MS) return { ...attempt, phase: 'countdown' }
      return attempt
    }

    case 'running': {
      if (lock !== targetLockOf(attempt)) return attempt
      const lastLockAt = attempt.startedAt + sumOf(attempt.splits)
      const splits = [...attempt.splits, now - lastLockAt]
      return { ...attempt, splits, phase: splits.length === passes ? 'result' : 'running' }
    }

    case 'result':
      return attempt
  }
}

export function useDrill(drill: { id: string; passes: number }) {
  const { wheel, frameTime } = useWheel()
  const { user } = useAuth()
  const { bestOnCurrentWheel, saveRun } = useRuns()

  const attempt = ref<Attempt>(FRESH_ATTEMPT)
  const isNewBest = ref(false)
  let trace: Trace = { t: [], x: [] }

  function reset() {
    attempt.value = FRESH_ATTEMPT
    isNewBest.value = false
  }

  watch([() => wheel.value?.key, user], reset)

  watch(frameTime, (now) => {
    if (!wheel.value || !user.value) return
    const next = advanceAttempt(attempt.value, drill.passes, lockSideOf(wheel.value.steering), now)
    if (next.phase === 'running' && attempt.value.phase !== 'running') trace = { t: [], x: [] }
    if (next.phase === 'running' || attempt.value.phase === 'running') {
      trace.t.push(Math.round(now - next.startedAt))
      trace.x.push(Math.round(wheel.value.steering * 32767))
    }
    if (attempt.value.phase === 'running' && next.phase === 'result') {
      const previousBest = bestOnCurrentWheel(drill.id)
      const savedMs = saveRun(drill.id, next.splits, trace)
      isNewBest.value = previousBest === undefined || savedMs < previousBest
    }
    attempt.value = next
  })

  return { attempt, isNewBest, reset }
}
