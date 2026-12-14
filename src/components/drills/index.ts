import type { Component } from 'vue'
import LockToLock from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'

export type Drill = { id: string; name: string; passes: number; blurb: string; screen: Component; demo: Component }

export const DRILLS: Drill[] = [
  {
    id: 'lock-to-lock',
    name: 'Lock-to-Lock',
    passes: 5,
    blurb: 'Hold the wheel at either lock, then swing to the opposite lock 5 times as fast as you can.',
    screen: LockToLock,
    demo: LockToLockDemo,
  },
]
