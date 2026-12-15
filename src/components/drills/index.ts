import type { Component } from 'vue'
import type { DrillSpec } from '../../composables/useDrill.ts'
import { lockToLock } from '../../composables/lockToLock.ts'
import { sideToSide } from '../../composables/sideToSide.ts'
import { tracking } from '../../composables/tracking.ts'
import { catchDrill } from '../../composables/catch.ts'
import LockToLock from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'
import Catch from './Catch.vue'
import CatchDemo from './CatchDemo.vue'

export type Drill = DrillSpec & { bar: Component; demo: Component }

export const DRILLS: Drill[] = [
  { ...lockToLock, bar: LockToLock, demo: LockToLockDemo },
  { ...sideToSide, bar: SideToSide, demo: SideToSideDemo },
  { ...tracking, bar: Tracking, demo: TrackingDemo },
  { ...catchDrill, bar: Catch, demo: CatchDemo },
]
