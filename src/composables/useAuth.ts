import { ref } from 'vue'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth'
import { app } from '../firebaseConfig.ts'

const auth = getAuth(app)
const user = ref<User | null>(null)
const authReady = ref(false)

onAuthStateChanged(auth, (signedInUser) => {
  user.value = signedInUser
  authReady.value = true
})

const POPUP_DISMISSED_CODES = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

async function signIn(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider())
    return result.user
  } catch (error) {
    const code = (error as { code?: string }).code ?? ''
    if (!POPUP_DISMISSED_CODES.includes(code)) console.error(error)
    return null
  }
}

const signOut = () => firebaseSignOut(auth)

export function useAuth() {
  return { user, authReady, signIn, signOut }
}
