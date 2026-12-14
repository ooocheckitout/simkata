import type { Component } from 'vue'
import type { DrillDefinition } from '../../composables/useDrill.ts'
import LockToLock from './LockToLock.vue'
import LockToLockDemo from './LockToLockDemo.vue'

type DrillListing = DrillDefinition & { component: Component; demo: Component; blurb: string }

export const DRILLS: DrillListing[] = [
  {
    id: 'lock-to-lock',
    name: 'Lock-to-Lock',
    passes: 5,
    component: LockToLock,
    demo: LockToLockDemo,
    blurb: 'Hold the wheel at either lock, then swing to the opposite lock 5 times as fast as you can.',
  },
]

export const drillById = (id: string) => DRILLS.find((drill) => drill.id === id)
