import type { DrillSpec } from './useDrill.ts'
import { degreesOf, type Wheel } from './useWheel.ts'
import { POINTS } from './useRuns.ts'

export const TRACKING_MS = 20_000
export const TRACKING_TOLERANCE_DEGREES = 10
const TRACKING_POINTS_PER_SECOND = 100

export const trackingTargetAt = (ms: number, wheel: Wheel) => {
  const s = ms / 1000
  const degrees = 150 * Math.sin((2 * Math.PI * s) / 9) + 70 * Math.sin((2 * Math.PI * s) / 4.3) + 27 * Math.sin((2 * Math.PI * s) / 2.1)
  const reach = wheel.rotation / 2 - 2 * TRACKING_TOLERANCE_DEGREES
  return Math.max(-reach, Math.min(reach, degrees))
}

export const isOnTrack = (wheel: Wheel, ms: number) => Math.abs(degreesOf(wheel) - trackingTargetAt(ms, wheel)) <= TRACKING_TOLERANCE_DEGREES

export const tracking: DrillSpec = {
  id: 'tracking',
  icon: '/icons/tracking.svg',
  name: 'Tracking',
  tag: '20 SECONDS',
  blurb: 'Keep the wheel inside a slowly drifting band for 20 seconds. Earn points for every moment inside it. Smooth, small corrections win.',
  prompt: 'Hold the wheel at center',
  hold: 'HOLD AT CENTER',
  progress: (_, ms) => `${((TRACKING_MS - Math.min(ms, TRACKING_MS)) / 1000).toFixed(1)} S LEFT`,
  rules: {
    plan: () => [],
    startPose: (wheel) => (isOnTrack(wheel, 0) ? 0 : null),
    run(attempt, wheel, now) {
      const elapsed = Math.min(now - attempt.startedAt, TRACKING_MS)
      const frameMs = attempt.startedAt + elapsed - (attempt.mark ?? attempt.startedAt)
      const onTrackMs = (attempt.splits[0] ?? 0) + (isOnTrack(wheel, elapsed) ? frameMs : 0)
      return { ...attempt, splits: [onTrackMs], mark: now, phase: elapsed === TRACKING_MS ? 'result' : 'running' }
    },
    score: (attempt) => Math.round(((attempt.splits[0] ?? 0) * TRACKING_POINTS_PER_SECOND) / 1000),
  },
  scoring: POINTS,
}
