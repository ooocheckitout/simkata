import { ref, watch } from 'vue'
import { addDoc, collection, doc, getFirestore, onSnapshot, query, setDoc, where } from 'firebase/firestore'
import { app } from '../firebaseConfig.ts'
import { useWheel } from './useWheel.ts'
import { useAuth } from './useAuth.ts'

export type Run = { uid: string; drill: string; wheel: string; ms: number; splits: number[]; at: string }
export type LeaderboardEntry = { name: string; photo: string | null; ms: number; wheel: string; at: string }

export const db = getFirestore(app)

export const toSeconds = (ms: number) => (ms / 1000).toFixed(3)

const { user } = useAuth()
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

export function useRuns() {
  const { wheel } = useWheel()

  const runsOnCurrentWheel = (drill: string) =>
    myRuns.value.filter((run) => run.drill === drill && run.wheel === wheel.value?.key)

  function bestOnCurrentWheel(drill: string) {
    const times = runsOnCurrentWheel(drill).map((run) => run.ms)
    return times.length ? Math.min(...times) : undefined
  }

  function saveRun(run: Run) {
    const driver = user.value!
    const bestOnAnyWheel = Math.min(...myRuns.value.filter((saved) => saved.drill === run.drill).map((saved) => saved.ms))
    addDoc(collection(db, 'runs'), run).catch(console.error)
    if (run.ms >= bestOnAnyWheel) return
    const entry: LeaderboardEntry = {
      name: driver.displayName ?? 'Anonymous',
      photo: driver.photoURL,
      ms: run.ms,
      wheel: wheel.value?.preset.name ?? run.wheel,
      at: run.at,
    }
    setDoc(doc(db, 'leaderboards', run.drill, 'entries', driver.uid), entry).catch(console.error)
  }

  return { runsOnCurrentWheel, bestOnCurrentWheel, saveRun }
}
