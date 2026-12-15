import type { Component } from 'vue'
import {
  LOCK_PASSES,
  LOCK_TO_LOCK,
  SIDE_TARGET_COUNT,
  SIDE_TO_SIDE,
  TRACKING,
  TRACKING_MS,
  sideTargetOf,
  type Attempt,
  type DrillRules,
} from '../../composables/useDrill.ts'
import { POINTS, TIME, type Scoring } from '../../composables/useRuns.ts'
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

export const DRILLS: Drill[] = [
  {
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
    blurb: 'One full turn right, settle, back to dead center, then one full turn left. 5 swings. Overshoot and you lose time: know where the wheel is. Set your wheel rotation in settings first.',
    prompt: 'Hold the wheel at center',
    hold: 'HOLD AT CENTER',
    progress: (attempt) => `${sideTargetName(sideTargetOf(attempt))} · ${SIDE_TARGET_COUNT - attempt.splits.length} TO GO`,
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
    blurb: 'Keep the wheel inside a slowly drifting band for 20 seconds. Earn points for every moment inside it. Smooth, small corrections win.',
    prompt: 'Hold the wheel at center',
    hold: 'HOLD AT CENTER',
    progress: (_, ms) => `${((TRACKING_MS - Math.min(ms, TRACKING_MS)) / 1000).toFixed(1)} S LEFT`,
    rules: TRACKING,
    scoring: POINTS,
    bar: Tracking,
    demo: TrackingDemo,
  },
]
