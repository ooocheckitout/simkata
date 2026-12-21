import type { Component } from 'vue'
import type { DrillSpec } from '../../composables/useDrill.ts'
import Invaders, { invaders } from './Invaders.vue'
import InvadersDemo from './InvadersDemo.vue'
import LockToLock, { lockToLock } from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide, { sideToSide } from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking, { tracking } from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'

export type Drill = DrillSpec & { bar: Component; demo: Component }

export const DRILLS: Drill[] = [
  { ...lockToLock, bar: LockToLock, demo: LockToLockDemo },
  { ...sideToSide, bar: SideToSide, demo: SideToSideDemo },
  { ...tracking, bar: Tracking, demo: TrackingDemo },
  { ...invaders, bar: Invaders, demo: InvadersDemo },
]
