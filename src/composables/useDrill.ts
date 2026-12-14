import { computed, ref } from 'vue'
import { useWheel } from './useWheel.ts'
import { useRuns } from './useRuns.ts'
import { useAuth } from './useAuth.ts'

export const LOCK_THRESHOLD = 0.97
export const HOLD_TO_ARM_MS = 500
export const COUNTDOWN_MS = 3000
export const LOCK_ZONE_WIDTH_PERCENT = (1 - LOCK_THRESHOLD) * 50

export interface DrillDefinition {
  id: string
  name: string
  passes: number
}

export type DrillPhase = 'ready' | 'countdown' | 'running' | 'result'
export type LockSide = -1 | 0 | 1

export interface DrillState {
  passes: number
  phase: DrillPhase
  heldSide: LockSide
  heldSince: number
  startSide: LockSide
  phaseStartedAt: number
  targetSide: LockSide
  lastLockAt: number
  splits: number[]
  totalMs: number
}

export const freshDrill = (passes: number): DrillState => ({
  passes,
  phase: 'ready',
  heldSide: 0,
  heldSince: 0,
  startSide: 0,
  phaseStartedAt: 0,
  targetSide: 0,
  lastLockAt: 0,
  splits: [],
  totalMs: 0,
})

export function lockSideOf(steering: number): LockSide {
  if (steering <= -LOCK_THRESHOLD) return -1
  if (steering >= LOCK_THRESHOLD) return 1
  return 0
}

export const steeringToBarPercent = (steering: number) => 50 + Math.max(-1, Math.min(1, steering)) * 50

const oppositeSide = (side: LockSide) => -side as LockSide

export function advanceDrill(drill: DrillState, steering: number, now: number): DrillState {
  const side = lockSideOf(steering)

  switch (drill.phase) {
    case 'result':
      return drill

    case 'ready': {
      if (side === 0) return drill.heldSide === 0 ? drill : { ...drill, heldSide: 0 }
      if (side !== drill.heldSide) return { ...drill, heldSide: side, heldSince: now }
      const heldLongEnough = now - drill.heldSince >= HOLD_TO_ARM_MS
      if (!heldLongEnough) return drill
      return { ...drill, phase: 'countdown', startSide: side, phaseStartedAt: now, heldSide: 0 }
    }

    case 'countdown': {
      if (side !== drill.startSide) return freshDrill(drill.passes)
      const countdownOver = now - drill.phaseStartedAt >= COUNTDOWN_MS
      if (!countdownOver) return drill
      return { ...drill, phase: 'running', phaseStartedAt: now, lastLockAt: now, targetSide: oppositeSide(drill.startSide), splits: [] }
    }

    case 'running': {
      if (side !== drill.targetSide) return drill
      const splits = [...drill.splits, now - drill.lastLockAt]
      if (splits.length === drill.passes) return { ...drill, phase: 'result', splits, totalMs: now - drill.phaseStartedAt }
      return { ...drill, splits, targetSide: oppositeSide(drill.targetSide), lastLockAt: now }
    }
  }
}

export function useDrill(definition: DrillDefinition) {
  const drill = ref<DrillState>(freshDrill(definition.passes))
  const isNewBest = ref(false)

  const { wheel, steering } = useWheel(onFrame)
  const { runsOnCurrentWheel, bestOnCurrentWheel, saveRun } = useRuns()
  const { user } = useAuth()

  function reset() {
    drill.value = freshDrill(definition.passes)
    isNewBest.value = false
  }

  function onFrame(frameTime: number, wheelMissingOrChanged: boolean) {
    if (wheelMissingOrChanged) reset()
    if (!wheel.value) return
    if (!user.value) {
      if (drill.value.phase !== 'ready') reset()
      return
    }
    const next = advanceDrill(drill.value, steering.value, frameTime)
    const justFinished = drill.value.phase === 'running' && next.phase === 'result'
    if (justFinished) saveFinishedDrill(next)
    drill.value = next
  }

  function saveFinishedDrill(finished: DrillState) {
    const previousBest = bestOnCurrentWheel(definition.id)
    const ms = Math.round(finished.totalMs)
    saveRun({
      uid: user.value!.uid,
      drill: definition.id,
      wheel: wheel.value!.key,
      ms,
      splits: finished.splits.map(Math.round),
      at: new Date().toISOString(),
    })
    isNewBest.value = previousBest === undefined || ms < previousBest
  }

  const lastTenRuns = computed(() => runsOnCurrentWheel(definition.id).slice(-10))

  return { drill, lastTenRuns, isNewBest, reset }
}
