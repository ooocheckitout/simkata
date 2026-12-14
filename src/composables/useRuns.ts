import { ref, watch } from 'vue'
import { addDoc, collection, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import { db } from '../firebase.ts'
import { useAuth } from './useAuth.ts'
import { useWheel } from './useWheel.ts'

type Run = { uid: string; drill: string; wheel: string; ms: number; splits: number[]; at: string }
export type LeaderboardEntry = { name: string; photo: string | null; ms: number; wheel: string; at: string }

export const toSeconds = (ms: number) => (ms / 1000).toFixed(3)

const { user } = useAuth()
const { wheel } = useWheel()
const myRuns = ref<Run[]>([])
let stopListeningToMyRuns = () => {}

watch(user, (signedInUser) => {
  stopListeningToMyRuns()
  myRuns.value = []
  if (!signedInUser) return
  const myRunsQuery = query(collection(db, 'runs'), where('uid', '==', signedInUser.uid))
  stopListeningToMyRuns = onSnapshot(myRunsQuery, (snapshot) => {
    myRuns.value = snapshot.docs.map((runDoc) => runDoc.data() as Run).sort((a, b) => a.at.localeCompare(b.at))
  }, console.error)
}, { immediate: true })

function runsOnCurrentWheel(drill: string) {
  return myRuns.value.filter((run) => run.drill === drill && run.wheel === wheel.value?.key)
}

function bestOnCurrentWheel(drill: string) {
  const times = runsOnCurrentWheel(drill).map((run) => run.ms)
  return times.length ? Math.min(...times) : undefined
}

function saveRun(drill: string, splits: number[]) {
  const driver = user.value!
  const currentWheel = wheel.value!
  const run: Run = {
    uid: driver.uid,
    drill,
    wheel: currentWheel.key,
    ms: Math.round(splits.reduce((sum, split) => sum + split, 0)),
    splits: splits.map(Math.round),
    at: new Date().toISOString(),
  }
  const bestOnAnyWheel = Math.min(...myRuns.value.filter((saved) => saved.drill === drill).map((saved) => saved.ms))

  addDoc(collection(db, 'runs'), run).catch(console.error)

  if (run.ms < bestOnAnyWheel) {
    const entry: LeaderboardEntry = { name: driver.displayName ?? 'Anonymous', photo: driver.photoURL, ms: run.ms, wheel: currentWheel.name, at: run.at }
    setDoc(doc(db, 'leaderboards', drill, 'entries', driver.uid), entry).catch(console.error)
  }

  return run.ms
}

export function useRuns() {
  return { runsOnCurrentWheel, bestOnCurrentWheel, saveRun }
}
