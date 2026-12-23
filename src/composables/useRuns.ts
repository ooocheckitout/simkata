import { ref, watch } from 'vue'
import { collection, doc, onSnapshot, query, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from '../firebase.ts'
import { useAuth } from './useAuth.ts'
import { deviceSetup, useWheel, type DeviceSetup } from './useWheel.ts'

// Raw input samples for offline analysis: t = ms since run start, x = steering * 32767, throttle = 0 to 10000 (Gamepad API, one per frame).
export type Trace = { t: number[]; x: number[]; throttle: number[] }
// ponytail: traces longer than this are dropped to stay under Firestore's 1 MiB doc limit, chunk them if long runs matter
const MAX_TRACE_SAMPLES = 20000

type Run = { uid: string; drill: string; wheel: string; ms: number; splits: number[]; at: string; points?: number }
export type LeaderboardEntry = { name: string; photo: string | null; wheel: string; at: string; ms?: number; points?: number }

export const toSeconds = (ms: number) => (ms / 1000).toFixed(3)

export type Scoring = { field: 'ms' | 'points'; higherIsBetter: boolean; label: string; unit: string; caption: string; value: (score: number) => string }
export const TIME: Scoring = { field: 'ms', higherIsBetter: false, label: 'TIME', unit: 's', caption: 'Shorter is faster', value: toSeconds }
export const POINTS: Scoring = { field: 'points', higherIsBetter: true, label: 'POINTS', unit: 'pts', caption: 'More is steadier', value: String }

type ScoredDrill = { id: string; scoring: Scoring }

export const formatScore = (scoring: Scoring, score: number) => `${scoring.value(score)} ${scoring.unit}`
export const scoreOf = (scoring: Scoring, scored: { ms?: number; points?: number }) => scored[scoring.field]!
export const isBetter = (scoring: Scoring, score: number, than: number) => (scoring.higherIsBetter ? score > than : score < than)
const bestOf = (scoring: Scoring, scores: number[]) =>
  scores.length ? (scoring.higherIsBetter ? Math.max(...scores) : Math.min(...scores)) : undefined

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

function runsOnCurrentWheel(drill: ScoredDrill) {
  return myRuns.value.filter((run) => run.drill === drill.id && run.wheel === wheel.value?.key)
}

function bestOnCurrentWheel(drill: ScoredDrill) {
  return bestOf(drill.scoring, runsOnCurrentWheel(drill).map((run) => scoreOf(drill.scoring, run)))
}

function saveRun(drill: ScoredDrill, result: { ms: number; score: number; splits: number[] }, trace: Trace) {
  const driver = user.value!
  const currentWheel = wheel.value!
  const run: Run & { setup: DeviceSetup } = {
    uid: driver.uid,
    drill: drill.id,
    wheel: currentWheel.key,
    ms: Math.round(result.ms),
    splits: result.splits.map(Math.round),
    at: new Date().toISOString(),
    setup: deviceSetup(),
    [drill.scoring.field]: result.score,
  }
  const bestOnAnyWheel = bestOf(drill.scoring, myRuns.value.filter((saved) => saved.drill === drill.id).map((saved) => scoreOf(drill.scoring, saved)))

  const runRef = doc(collection(db, 'runs'))
  const batch = writeBatch(db).set(runRef, run)
  if (trace.t.length <= MAX_TRACE_SAMPLES) batch.set(doc(db, 'traces', runRef.id), { uid: run.uid, rotation: currentWheel.rotation, ...trace })
  batch.commit().catch(console.error)

  if (bestOnAnyWheel === undefined || isBetter(drill.scoring, result.score, bestOnAnyWheel)) {
    const entry: LeaderboardEntry = { name: driver.displayName ?? 'Anonymous', photo: driver.photoURL, wheel: currentWheel.name, at: run.at, [drill.scoring.field]: result.score }
    setDoc(doc(db, 'leaderboards', drill.id, 'entries', driver.uid), entry).catch(console.error)
  }
}

export function useRuns() {
  return { runsOnCurrentWheel, bestOnCurrentWheel, saveRun }
}
