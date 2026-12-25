// Tably's own Firebase connection. Same project as the rest of the portfolio
// (brightstack-portfolio), same named Firestore database ("default").
import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth'
import { initializeFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyC6EIvX77Dm8MYeZ4mAUlh8PYhiwmssW2Q',
  authDomain: 'brightstack-portfolio.firebaseapp.com',
  projectId: 'brightstack-portfolio',
  storageBucket: 'brightstack-portfolio.firebasestorage.app',
  messagingSenderId: '1063629053655',
  appId: '1:1063629053655:web:3c80553bdc0c16cc089a92',
}

const app = initializeApp(firebaseConfig, 'tably')
export const auth = getAuth(app)
export const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, 'default')

// Resolves with the signed-in user. Waits for a saved session to load first, so a
// returning visitor keeps their own demo restaurant, and signs in anonymously only
// when there is no session at all.
export async function ensureUser() {
  await auth.authStateReady()
  if (auth.currentUser) return auth.currentUser
  const cred = await signInAnonymously(auth)
  return cred.user
}

export { onAuthStateChanged }
