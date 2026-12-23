import { computed, watch } from 'vue'
import { addDoc, collection } from 'firebase/firestore'
import { db } from '../firebase.ts'
import { useAuth } from './useAuth.ts'
import { deviceSetup, useWheel } from './useWheel.ts'

export function logConnections() {
  const { user } = useAuth()
  const { connectedDevices } = useWheel()

  const connection = computed(() =>
    user.value && connectedDevices.value.length ? JSON.stringify({ uid: user.value.uid, setup: deviceSetup() }) : null,
  )

  watch(connection, (snapshot) => {
    if (snapshot) addDoc(collection(db, 'connections'), { ...JSON.parse(snapshot), at: new Date().toISOString() }).catch(console.error)
  }, { immediate: true })
}
