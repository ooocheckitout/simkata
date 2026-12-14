import { ref } from 'vue'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth'
import { auth } from '../firebase.ts'

const user = ref<User | null>(null)
const authReady = ref(false)

onAuthStateChanged(auth, (signedInUser) => {
  user.value = signedInUser
  authReady.value = true
})

const POPUP_DISMISSED_CODES = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

function signIn() {
  signInWithPopup(auth, new GoogleAuthProvider()).catch((error) => {
    if (!POPUP_DISMISSED_CODES.includes(error.code)) console.error(error)
  })
}

const signOut = () => firebaseSignOut(auth)

export function useAuth() {
  return { user, authReady, signIn, signOut }
}
