import { split, type Attempt, type Step } from './useDrill.ts'
import { degreesOf, type Wheel } from './useWheel.ts'

export const ZONE_DEGREES = 10
const SETTLE_MS = 300

export const isCentered = (wheel: Wheel) => Math.abs(degreesOf(wheel)) <= ZONE_DEGREES
export const settleAt = (degrees: number): Step => ({ degrees, holdMs: SETTLE_MS })
export const stepOf = (attempt: Attempt) => attempt.plan[attempt.splits.length]
export const stepsLeft = (attempt: Attempt) => attempt.plan.length - attempt.splits.length

export function holdSteps(attempt: Attempt, wheel: Wheel, now: number): Attempt {
  if (Math.abs(degreesOf(wheel) - stepOf(attempt).degrees) > ZONE_DEGREES) return attempt.mark === null ? attempt : { ...attempt, mark: null }
  if (attempt.mark === null) return { ...attempt, mark: now }
  if (now - attempt.mark < stepOf(attempt).holdMs) return attempt
  return split(attempt, now, attempt.plan.length)
}
