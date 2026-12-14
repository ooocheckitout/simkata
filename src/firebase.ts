import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const app = initializeApp({
  apiKey: 'AIzaSyCfZ0sPqMx5jfATTV7WlQlrLfQbsMo1TgA',
  authDomain: 'simkata-21627.firebaseapp.com',
  projectId: 'simkata-21627',
  storageBucket: 'simkata-21627.firebasestorage.app',
  messagingSenderId: '1051054518976',
  appId: '1:1051054518976:web:205565e4b3bfaabffcf325',
})

export const auth = getAuth(app)
export const db = getFirestore(app)
