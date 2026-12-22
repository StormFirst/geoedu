import { useState } from 'react'
import { NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { BookOpen, FileText, LayoutDashboard, LogOut, Map, Menu, Users } from 'lucide-react'
import clsx from 'clsx'
import { useAuth } from './auth'
import { DataProvider, useData } from './data'
import { ROLES, Spinner } from './ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import UsersPage from './pages/Users'
import Topics from './pages/Topics'
import TopicEditor from './pages/TopicEditor'
import Tests from './pages/Tests'
import TestEditor from './pages/TestEditor'

const LINKS = [
  { to: '/', label: 'Umumiy holat', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Foydalanuvchilar', icon: Users },
  { to: '/topics', label: 'Mavzular', icon: BookOpen },
  { to: '/tests', label: 'Testlar', icon: FileText },
]

function Layout() {
  const { user, logout } = useAuth()
  const { status, reload } = useData()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-h-screen">
      {open && <div className="fixed inset-0 z-20 bg-gray-900/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={clsx('fixed lg:sticky top-0 z-30 h-screen w-60 shrink-0 bg-white border-r border-gray-200 flex flex-col transition-transform lg:translate-x-0', !open && '-translate-x-full')}>
        <div className="flex items-center gap-3 px-5 h-16 border-b border-gray-200">
          <span className="w-8 h-8 rounded-lg bg-primary-600 text-white grid place-items-center"><Map size={17} /></span>
          <div className="leading-tight">
            <p className="font-bold text-sm">Geo Gat Akademiya</p>
            <p className="text-xs text-gray-500">Boshqaruv paneli</p>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {LINKS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => clsx('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium', isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100')}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-gray-200">
          <div className="px-3 py-2">
            <p className="text-sm font-medium truncate">{user.name || user.email}</p>
            <p className="text-xs text-gray-500">{ROLES[user.role]}</p>
          </div>
          <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">
            <LogOut size={18} /> Chiqish
          </button>
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <div className="lg:hidden flex items-center gap-2 h-14 px-3 bg-white border-b border-gray-200">
          <button onClick={() => setOpen(true)} className="icon-btn" aria-label="Menyu"><Menu size={20} /></button>
          <span className="font-semibold text-sm">Boshqaruv paneli</span>
        </div>
        <main className="max-w-6xl mx-auto p-4 sm:p-8">
          {status === 'loading' && <Spinner />}
          {status === 'error' && (
            <div className="card p-8 text-center">
              <p className="mb-4 text-gray-700">Ma'lumotlarni yuklab bo'lmadi. Internet aloqasi yoki Firestore qoidalarini tekshiring.</p>
              <button onClick={reload} className="btn-primary">Qayta urinish</button>
            </div>
          )}
          {status === 'ready' && <Outlet />}
        </main>
      </div>
    </div>
  )
}

function Message({ children }) {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="card p-8 max-w-md text-center">
        <p className="text-gray-800 mb-2">{children}</p>
        <p className="text-sm text-gray-500 mb-6">{user?.email}</p>
        <button onClick={logout} className="btn-primary">Boshqa hisob bilan kirish</button>
      </div>
    </div>
  )
}

export default function App() {
  const { status } = useAuth()
  if (status === 'loading') return <Spinner />
  if (status === 'out') return <Login />
  if (status === 'denied') return <Message>Bu hisobda boshqaruv paneliga kirish huquqi yo'q.</Message>
  if (status === 'error') return <Message>Hisob ma'lumotini tekshirib bo'lmadi. Sahifani yangilang.</Message>
  return (
    <DataProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="topics" element={<Topics />} />
          <Route path="topics/:topicId" element={<TopicEditor />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:topicId" element={<TestEditor />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  )
}
