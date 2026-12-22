import { shallowRef } from 'vue'
import { DRILLS } from '../components/drills/index.ts'

export const selectedDrill = shallowRef(DRILLS[0])
