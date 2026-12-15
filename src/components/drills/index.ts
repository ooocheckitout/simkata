import type { Component } from 'vue'
import type { DrillSpec } from '../../composables/useDrill.ts'
import LockToLock, { lockToLock } from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide, { sideToSide } from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking, { tracking } from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'
import Catch, { catchDrill } from './Catch.vue'
import CatchDemo from './CatchDemo.vue'

export type Drill = DrillSpec & { bar: Component; demo: Component }

export const DRILLS: Drill[] = [
  { ...lockToLock, bar: LockToLock, demo: LockToLockDemo },
  { ...sideToSide, bar: SideToSide, demo: SideToSideDemo },
  { ...tracking, bar: Tracking, demo: TrackingDemo },
  { ...catchDrill, bar: Catch, demo: CatchDemo },
]
