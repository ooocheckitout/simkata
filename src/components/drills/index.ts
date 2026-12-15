import type { Component } from 'vue'
import {
  CATCH,
  CATCHES,
  LOCK_PASSES,
  LOCK_TO_LOCK,
  SIDE_TO_SIDE,
  TRACKING,
  TRACKING_MS,
  stepOf,
  type Attempt,
  type DrillRules,
} from '../../composables/useDrill.ts'
import { POINTS, TIME, type Scoring } from '../../composables/useRuns.ts'
import Catch from './Catch.vue'
import CatchDemo from './CatchDemo.vue'
import LockToLock from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'

export type Drill = {
  id: string
  name: string
  tag: string
  icon: string
  blurb: string
  prompt: string
  hold: string
  progress: (attempt: Attempt, ms: number) => string
  rules: DrillRules
  scoring: Scoring
  bar: Component
  demo: Component
}

const sideTargetName = (degrees: number) => (degrees === 0 ? 'CENTER' : degrees > 0 ? 'RIGHT TURN' : 'LEFT TURN')
const stepsLeft = (attempt: Attempt) => attempt.plan.length - attempt.splits.length
const catchesLeft = (attempt: Attempt) => Math.ceil(stepsLeft(attempt) / 2)

export const DRILLS: Drill[] = [
  {
    id: 'lock-to-lock',
    icon: '/icons/lock-to-lock.svg',
    name: 'Lock-to-Lock',
    tag: '5 LOCKS',
    blurb: 'A spin or a tight hairpin needs the full wheel in an instant. This builds fast hands across the whole range. Swing from lock to lock.',
    prompt: 'Hold at either lock',
    hold: 'HOLD AT THE LOCK',
    progress: (attempt) => {
      const locksLeft = LOCK_PASSES - attempt.splits.length
      return `${locksLeft} ${locksLeft === 1 ? 'LOCK' : 'LOCKS'} TO GO`
    },
    rules: LOCK_TO_LOCK,
    scoring: TIME,
    bar: LockToLock,
    demo: LockToLockDemo,
  },
  {
    id: 'side-to-side',
    icon: '/icons/side-to-side.svg',
    name: 'Side to Side',
    tag: '5 SWINGS',
    blurb: 'Out of a chicane, the wheels must be straight again without looking at your hands. This teaches you to feel where center is. Turn fully one side, back to center, then fully the opposite side.',
    prompt: 'Hold the wheel at center',
    hold: 'HOLD AT CENTER',
    progress: (attempt) => `${sideTargetName(stepOf(attempt).degrees)} · ${stepsLeft(attempt)} TO GO`,
    rules: SIDE_TO_SIDE,
    scoring: TIME,
    bar: SideToSide,
    demo: SideToSideDemo,
  },
  {
    id: 'tracking',
    icon: '/icons/tracking.svg',
    name: 'Tracking',
    tag: '20 SECONDS',
    blurb: 'Through a long, fast corner, the car needs a steady wheel. This teaches small, smooth corrections. Keep the wheel inside the moving band.',
    prompt: 'Hold the wheel at center',
    hold: 'HOLD AT CENTER',
    progress: (_, ms) => `${((TRACKING_MS - Math.min(ms, TRACKING_MS)) / 1000).toFixed(1)} S LEFT`,
    rules: TRACKING,
    scoring: POINTS,
    bar: Tracking,
    demo: TrackingDemo,
  },
  {
    id: 'catch',
    icon: '/icons/catch.svg',
    name: 'Catch',
    tag: `${CATCHES} CATCHES`,
    blurb: 'When the rear slides out on corner exit, you have a split second to countersteer. This teaches a quick, accurate catch and a clean unwind. Snap to each target, hold, then return to center.',
    prompt: 'Hold the wheel at center',
    hold: 'HOLD AT CENTER',
    progress: (attempt) => (stepOf(attempt).degrees === 0 ? `UNWIND · ${catchesLeft(attempt) - 1} TO GO` : `CATCH · ${catchesLeft(attempt)} TO GO`),
    rules: CATCH,
    scoring: TIME,
    bar: Catch,
    demo: CatchDemo,
  },
]
