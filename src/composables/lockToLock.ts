import { split, totalTime, type Attempt, type DrillSpec } from './useDrill.ts'
import { TIME } from './useRuns.ts'

export const LOCK_THRESHOLD = 0.97
const LOCK_PASSES = 5

export type LockSide = -1 | 0 | 1

export function lockSideOf(steering: number): LockSide {
  if (steering <= -LOCK_THRESHOLD) return -1
  if (steering >= LOCK_THRESHOLD) return 1
  return 0
}

export const targetLockOf = (attempt: Attempt) =>
  ((attempt.splits.length % 2 === 0 ? -1 : 1) * (attempt.startPose ?? 0)) as LockSide

export const lockToLock: DrillSpec = {
  id: 'lock-to-lock',
  icon: '/icons/lock-to-lock.svg',
  name: 'Lock-to-Lock',
  tag: '5 LOCKS',
  blurb: 'Hold the wheel at either lock, then swing to the opposite lock 5 times as fast as you can.',
  prompt: 'Hold at either lock',
  hold: 'HOLD AT THE LOCK',
  progress: (attempt) => {
    const locksLeft = LOCK_PASSES - attempt.splits.length
    return `${locksLeft} ${locksLeft === 1 ? 'LOCK' : 'LOCKS'} TO GO`
  },
  rules: {
    plan: () => [],
    startPose: (wheel) => lockSideOf(wheel.steering) || null,
    run(attempt, wheel, now) {
      return lockSideOf(wheel.steering) === targetLockOf(attempt) ? split(attempt, now, LOCK_PASSES) : attempt
    },
    score: totalTime,
  },
  scoring: TIME,
}
