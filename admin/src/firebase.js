import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { connectStorageEmulator, getStorage } from 'firebase/storage'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
const useEmulator = env.DEV && env.VITE_USE_EMULATOR === 'true'

const connectAuth = (instance) => {
  if (useEmulator) connectAuthEmulator(instance, 'http://127.0.0.1:9099', { disableWarnings: true })
  return instance
}

const app = initializeApp(config)
export const auth = connectAuth(getAuth(app))
export const db = getFirestore(app)
export const storage = getStorage(app)

if (useEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}

// A separate app instance keeps the administrator signed in while the new account is created.
export async function createAccount(email, password) {
  const temp = initializeApp(config, `create-${Date.now()}`)
  try {
    const { user } = await createUserWithEmailAndPassword(connectAuth(getAuth(temp)), email, password)
    return user
  } finally {
    await deleteApp(temp)
  }
}
