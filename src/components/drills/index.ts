import type { Component } from 'vue'
import { LOCK_TO_LOCK, SIDE_TO_SIDE, TRACKING, type DrillRules } from '../../composables/useDrill.ts'
import { POINTS, TIME, type Scoring } from '../../composables/useRuns.ts'
import LockToLock from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'

export type Drill = { id: string; name: string; tag: string; icon: string; blurb: string; rules: DrillRules; scoring: Scoring; screen: Component; demo: Component }

export const DRILLS: Drill[] = [
  {
    id: 'lock-to-lock',
    icon: '/icons/lock-to-lock.svg',
    name: 'Lock-to-Lock',
    tag: '5 LOCKS',
    blurb: 'Hold the wheel at either lock, then swing to the opposite lock 5 times as fast as you can.',
    rules: LOCK_TO_LOCK,
    scoring: TIME,
    screen: LockToLock,
    demo: LockToLockDemo,
  },
  {
    id: 'side-to-side',
    icon: '/icons/side-to-side.svg',
    name: 'Side to Side',
    tag: '5 SWINGS',
    blurb: 'One full turn right, settle, back to dead center, then one full turn left. 5 swings. Overshoot and you lose time: know where the wheel is. Set your wheel rotation in settings first.',
    rules: SIDE_TO_SIDE,
    scoring: TIME,
    screen: SideToSide,
    demo: SideToSideDemo,
  },
  {
    id: 'tracking',
    icon: '/icons/tracking.svg',
    name: 'Tracking',
    tag: '20 SECONDS',
    blurb: 'Keep the wheel inside a slowly drifting band for 20 seconds. Earn points for every moment inside it. Smooth, small corrections win.',
    rules: TRACKING,
    scoring: POINTS,
    screen: Tracking,
    demo: TrackingDemo,
  },
]
