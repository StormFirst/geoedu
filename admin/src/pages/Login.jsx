import { useState } from 'react'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import toast from 'react-hot-toast'
import { auth } from '../firebase'
import { errorText } from '../ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  const reset = async () => {
    if (!email.trim()) return toast.error('Avval email manzilingizni yozing')
    try {
      await sendPasswordResetEmail(auth, email.trim())
      toast.success('Parolni tiklash havolasi emailga yuborildi')
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-7 space-y-4">
        <div className="mb-2">
          <h1 className="text-xl font-bold">Boshqaruv paneli</h1>
          <p className="text-sm text-gray-500 mt-1">Geo Gat Akademiya, administrator va o'qituvchilar uchun</p>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">Parol</label>
          <input id="password" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Kirilmoqda...' : 'Kirish'}</button>
        <button type="button" onClick={reset} className="block mx-auto text-sm text-primary-600 hover:underline">Parolni unutdingizmi?</button>
      </form>
    </div>
  )
}
