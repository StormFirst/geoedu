import { useState } from 'react'
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { Download, Search, UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { createAccount, db } from '../firebase'
import { useAuth } from '../auth'
import { useData } from '../data'
import { Modal, PageHeader, ROLES, errorText } from '../ui'

const splitName = (name) => {
  const [firstName = '', ...rest] = name.trim().split(/\s+/)
  return { name: name.trim(), firstName, lastName: rest.join(' ') }
}

const averageScore = (u) => {
  const r = u.testResults || []
  return r.length ? Math.round(r.reduce((s, x) => s + (x.score || 0), 0) / r.length) : null
}

const csvCell = (value) => {
  let text = String(value ?? '')
  // Stops spreadsheet programs from running user-entered text as a formula.
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function AddUser({ onClose }) {
  const { setUsers } = useData()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', university: '' })
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Ismni kiriting')
    setBusy(true)
    try {
      const account = await createAccount(form.email.trim(), form.password)
      const profile = {
        uid: account.uid, email: account.email, ...splitName(form.name),
        university: form.university.trim(), role: form.role,
        joinDate: new Date().toISOString().split('T')[0],
        completedTopics: [], testResults: [], certificates: [], savedMarkers: [], totalScore: 0, avatar: null,
      }
      await setDoc(doc(db, 'users', account.uid), { ...profile, createdAt: serverTimestamp() })
      setUsers((prev) => [{ ...profile, id: account.uid }, ...prev])
      toast.success("Foydalanuvchi qo'shildi")
      onClose()
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Modal title="Yangi foydalanuvchi" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label" htmlFor="n-name">Ism va familiya</label><input id="n-name" required className="input" value={form.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="n-email">Email</label><input id="n-email" type="email" required autoComplete="off" className="input" value={form.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="n-pass">Vaqtinchalik parol</label><input id="n-pass" type="password" minLength={6} required autoComplete="new-password" className="input" value={form.password} onChange={set('password')} /></div>
        <div><label className="label" htmlFor="n-uni">Universitet</label><input id="n-uni" className="input" value={form.university} onChange={set('university')} /></div>
        <div><label className="label" htmlFor="n-role">Rol</label><RoleSelect id="n-role" value={form.role} onChange={set('role')} /></div>
        <button disabled={busy} className="btn-primary w-full">{busy ? "Qo'shilmoqda..." : "Qo'shish"}</button>
      </form>
    </Modal>
  )
}

const RoleSelect = (props) => (
  <select className="input" {...props}>
    {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
  </select>
)

function UserDetail({ user, onClose }) {
  const { user: me, isAdmin } = useAuth()
  const { setUsers, allTopics, tests } = useData()
  const [form, setForm] = useState({ name: user.name || '', university: user.university || '', role: user.role || 'student' })
  const [busy, setBusy] = useState(false)
  const isMe = user.id === me.uid
  const results = user.testResults || []
  const testTitle = (id) => Object.values(tests).find((t) => t.id === id)?.title.uz || id

  const run = async (action, message) => {
    setBusy(true)
    try {
      await action()
      toast.success(message)
      onClose()
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }
  const update = async (data) => {
    await updateDoc(doc(db, 'users', user.id), data)
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, ...data } : u)))
  }

  const save = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Ismni kiriting')
    run(() => update({ ...splitName(form.name), university: form.university.trim(), role: isMe ? user.role : form.role }), 'Saqlandi')
  }
  const resetProgress = () => {
    if (!window.confirm(`${user.name || user.email}: barcha ball, test natijalari va tugallangan mavzular o'chadi. Buni qaytarib bo'lmaydi. Davom etasizmi?`)) return
    run(() => update({ completedTopics: [], testResults: [], totalScore: 0 }), 'Natijalar tozalandi')
  }
  const remove = () => {
    if (!window.confirm(`${user.name || user.email} profili barcha natijalari bilan o'chiriladi. Buni qaytarib bo'lmaydi. Davom etasizmi?`)) return
    run(async () => {
      await deleteDoc(doc(db, 'users', user.id))
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
    }, "Profil o'chirildi")
  }

  return (
    <Modal title={user.name || user.email || 'Foydalanuvchi'} onClose={onClose} wide>
      <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
        <fieldset disabled={!isAdmin || busy} className="contents">
          <div><label className="label" htmlFor="u-name">Ism va familiya</label><input id="u-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label" htmlFor="u-email">Email</label><input id="u-email" className="input" value={user.email || ''} disabled /></div>
          <div><label className="label" htmlFor="u-uni">Universitet</label><input id="u-uni" className="input" value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="u-role">Rol</label>
            <RoleSelect id="u-role" value={form.role} disabled={isMe} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            {isMe && <p className="text-xs text-gray-500 mt-1">O'z rolingizni o'zgartira olmaysiz.</p>}
          </div>
          {isAdmin && <div className="sm:col-span-2"><button className="btn-primary">Saqlash</button></div>}
        </fieldset>
      </form>

      <div className="grid grid-cols-3 gap-4 my-6 py-4 border-y border-gray-200 text-center">
        <div><p className="text-xl font-bold tabular-nums">{user.totalScore || 0}</p><p className="text-xs text-gray-500">Ball</p></div>
        <div><p className="text-xl font-bold tabular-nums">{(user.completedTopics || []).length} / {allTopics.length}</p><p className="text-xs text-gray-500">Tugallangan mavzu</p></div>
        <div><p className="text-xl font-bold tabular-nums">{averageScore(user) ?? '—'}{averageScore(user) !== null && '%'}</p><p className="text-xs text-gray-500">O'rtacha natija</p></div>
      </div>

      <h3 className="font-semibold text-sm mb-2">Test natijalari</h3>
      {results.length === 0 ? <p className="text-sm text-gray-500">Hali test topshirmagan.</p> : (
        <ul className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
          {results.map((r) => (
            <li key={r.testId} className="flex justify-between gap-4 py-2 text-sm">
              <span className="truncate">{testTitle(r.testId)}</span>
              <span className={`shrink-0 tabular-nums ${r.passed ? 'text-green-700' : 'text-red-600'}`}>{r.correct}/{r.total} · {r.score}% · {r.date}</span>
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={resetProgress} className="btn-danger">Natijalarni tozalash</button>
            {!isMe && <button disabled={busy} onClick={remove} className="btn-danger">Profilni o'chirish</button>}
          </div>
          {!isMe && <p className="text-xs text-gray-500 mt-2">Profil o'chirilganda kirish hisobi Firebase Authentication'da qoladi. Uni butunlay yopish uchun Firebase Console'dan ham o'chiring.</p>}
        </div>
      )}
    </Modal>
  )
}

export default function Users() {
  const { isAdmin } = useAuth()
  const { users } = useData()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('all')
  const [selected, setSelected] = useState(null)
  const [adding, setAdding] = useState(false)

  const q = search.trim().toLowerCase()
  const rows = users
    .filter((u) => role === 'all' || (u.role || 'student') === role)
    .filter((u) => [u.name, u.email, u.university].some((v) => (v || '').toLowerCase().includes(q)))
    .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))

  const exportCsv = () => {
    const lines = [['Ism', 'Email', 'Universitet', 'Rol', 'Ball', 'Tugallangan mavzular', 'Topshirilgan testlar', "O'rtacha natija (%)", "Ro'yxatdan o'tgan"]]
    rows.forEach((u) => lines.push([u.name, u.email, u.university, ROLES[u.role] || ROLES.student, u.totalScore || 0, (u.completedTopics || []).length, (u.testResults || []).length, averageScore(u), u.joinDate]))
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'foydalanuvchilar.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="Foydalanuvchilar" subtitle={`${users.length} ta foydalanuvchi`}>
        <button onClick={exportCsv} className="btn-secondary"><Download size={16} /> Excel uchun CSV</button>
        {isAdmin && <button onClick={() => setAdding(true)} className="btn-primary"><UserPlus size={16} /> Qo'shish</button>}
      </PageHeader>

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-52">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input aria-label="Qidirish" className="input pl-9" placeholder="Ism, email yoki universitet" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select aria-label="Rol" className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="all">Barcha rollar</option>
          {Object.entries(ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-gray-200"><tr>{['Foydalanuvchi', 'Universitet', 'Rol', 'Ball', 'Mavzular', "O'rtacha"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((u) => (
              <tr key={u.id} onClick={() => setSelected(u)} className="hover:bg-gray-50 cursor-pointer">
                <td className="td"><button className="font-medium text-left hover:text-primary-700">{u.name || 'Ismsiz'}</button><p className="text-gray-500 text-xs">{u.email}</p></td>
                <td className="td text-gray-600">{u.university || '—'}</td>
                <td className="td">{ROLES[u.role] || ROLES.student}</td>
                <td className="td tabular-nums">{u.totalScore || 0}</td>
                <td className="td tabular-nums">{(u.completedTopics || []).length}</td>
                <td className="td tabular-nums">{averageScore(u) === null ? '—' : `${averageScore(u)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-sm text-gray-500">Hech kim topilmadi.</p>}
      </div>

      {adding && <AddUser onClose={() => setAdding(false)} />}
      {selected && <UserDetail key={selected.id} user={selected} onClose={() => setSelected(null)} />}
    </>
  )
}
