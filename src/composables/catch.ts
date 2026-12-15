import { totalTime, type Attempt, type DrillSpec } from './useDrill.ts'
import { ZONE_DEGREES, holdSteps, isCentered, settleAt, stepOf, stepsLeft } from './holdZones.ts'
import { TIME } from './useRuns.ts'

const CATCHES = 7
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

const catchesLeft = (attempt: Attempt) => Math.ceil(stepsLeft(attempt) / 2)

export const catchDrill: DrillSpec = {
  id: 'catch',
  icon: '/icons/catch.svg',
  name: 'Catch',
  tag: `${CATCHES} CATCHES`,
  blurb: `The rear steps out: snap the wheel to the target, hold it, then unwind to center. ${CATCHES} catches, from a flick to near full lock, at a random side and angle. Bigger slides take longer to settle. Every run covers the same total angle.`,
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (attempt) => (stepOf(attempt).degrees === 0 ? `UNWIND · ${catchesLeft(attempt) - 1} TO GO` : `CATCH · ${catchesLeft(attempt)} TO GO`),
  rules: {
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
  },
  scoring: TIME,
}
