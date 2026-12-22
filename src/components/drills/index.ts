import { h, type Component } from 'vue'
import type { DrillSpec } from '../../composables/useDrill.ts'
import StartLights, { startLights } from './StartLights.vue'
import StartLightsDemo from './StartLightsDemo.vue'
import Invaders, { invaders } from './Invaders.vue'
import InvadersDemo from './InvadersDemo.vue'
import LockToLock, { lockToLock } from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'
import SideToSide, { sideToSide } from './SideToSide.vue'
import SideToSideDemo from './SideToSideDemo.vue'
import Tracking, { tracking } from './Tracking.vue'
import TrackingDemo from './TrackingDemo.vue'
import SlotTrack, { slotTrackOn } from './SlotTrack.vue'
import SlotTrackDemo from './SlotTrackDemo.vue'
import MonzaSimplified, { monzaSimplified } from './monza-simplified/MonzaSimplified.vue'
import MonzaSimplifiedDemo from './monza-simplified/MonzaSimplifiedDemo.vue'
import { TRACKS } from '../../composables/slotTracks.ts'

export type Drill = DrillSpec & { bar: Component; demo: Component; start: 'digits' | 'lights' }

const slotTracks: Drill[] = TRACKS.map((track) => ({
  ...slotTrackOn(track),
  bar: (props) => h(SlotTrack, { ...props, track }),
  demo: () => h(SlotTrackDemo, { track }),
  start: 'digits',
}))

export const DRILLS: Drill[] = [
  { ...lockToLock, bar: LockToLock, demo: LockToLockDemo, start: 'digits' },
  { ...sideToSide, bar: SideToSide, demo: SideToSideDemo, start: 'digits' },
  { ...tracking, bar: Tracking, demo: TrackingDemo, start: 'digits' },
  { ...startLights, bar: StartLights, demo: StartLightsDemo, start: 'lights' },
  { ...invaders, bar: Invaders, demo: InvadersDemo, start: 'digits' },
  ...slotTracks,
  { ...monzaSimplified, bar: MonzaSimplified, demo: MonzaSimplifiedDemo, start: 'digits' },
]
