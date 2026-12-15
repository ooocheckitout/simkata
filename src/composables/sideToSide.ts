import { totalTime, type DrillSpec } from './useDrill.ts'
import { holdSteps, isCentered, settleAt, stepOf, stepsLeft } from './holdZones.ts'
import { TIME } from './useRuns.ts'

export const SIDE_DEGREES = 360
const SIDE_SWINGS = 5

const targetName = (degrees: number) => (degrees === 0 ? 'CENTER' : degrees > 0 ? 'RIGHT TURN' : 'LEFT TURN')

export const sideToSide: DrillSpec = {
  id: 'side-to-side',
  icon: '/icons/side-to-side.svg',
  name: 'Side to Side',
  tag: '5 SWINGS',
  blurb: 'One full turn right, settle, back to dead center, then one full turn left. 5 swings. Overshoot and you lose time: know where the wheel is. Set your wheel rotation in settings first.',
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (attempt) => `${targetName(stepOf(attempt).degrees)} · ${stepsLeft(attempt)} TO GO`,
  rules: {
    plan: () => Array.from({ length: SIDE_SWINGS }, (_, swing) => [settleAt(swing % 2 ? -SIDE_DEGREES : SIDE_DEGREES), settleAt(0)]).flat(),
    startPose: (wheel) => (isCentered(wheel) ? 0 : null),
    run: holdSteps,
    score: totalTime,
  },
  scoring: TIME,
}
