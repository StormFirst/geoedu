import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // status: 'loading' | 'out' | 'denied' | 'in' | 'error'
  const [state, setState] = useState({ status: 'loading', user: null })

  useEffect(
    () =>
      onAuthStateChanged(auth, async (account) => {
        if (!account) return setState({ status: 'out', user: null })
        setState({ status: 'loading', user: null })
        try {
          const snap = await getDoc(doc(db, 'users', account.uid))
          const user = { ...snap.data(), uid: account.uid, email: account.email }
          const allowed = user.role === 'admin' || user.role === 'teacher'
          if (auth.currentUser?.uid === account.uid) setState({ status: allowed ? 'in' : 'denied', user })
        } catch (err) {
          console.error(err)
          setState({ status: 'error', user: { email: account.email } })
        }
      }),
    []
  )

  const value = { ...state, isAdmin: state.user?.role === 'admin', logout: () => signOut(auth) }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
