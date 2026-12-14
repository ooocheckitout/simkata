import { ref, watch } from 'vue'
import { collection, doc, onSnapshot, query, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from '../firebase.ts'
import { useAuth } from './useAuth.ts'
import { useWheel } from './useWheel.ts'

// Raw steering samples for offline analysis: t = ms since run start, x = steering * 32767 (Gamepad API, one per frame).
export type Trace = { t: number[]; x: number[] }
// ponytail: traces longer than this are dropped to stay under Firestore's 1 MiB doc limit, chunk them if long runs matter
const MAX_TRACE_SAMPLES = 20000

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

function saveRun(drill: string, splits: number[], trace: Trace) {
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

  const runRef = doc(collection(db, 'runs'))
  const batch = writeBatch(db).set(runRef, run)
  if (trace.t.length <= MAX_TRACE_SAMPLES) batch.set(doc(db, 'traces', runRef.id), { uid: run.uid, ...trace })
  batch.commit().catch(console.error)

  if (run.ms < bestOnAnyWheel) {
    const entry: LeaderboardEntry = { name: driver.displayName ?? 'Anonymous', photo: driver.photoURL, ms: run.ms, wheel: currentWheel.name, at: run.at }
    setDoc(doc(db, 'leaderboards', drill, 'entries', driver.uid), entry).catch(console.error)
  }

  return run.ms
}

export function useRuns() {
  return { runsOnCurrentWheel, bestOnCurrentWheel, saveRun }
}
