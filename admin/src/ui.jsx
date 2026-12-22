import { useEffect, useRef } from 'react'
import { Loader2, X } from 'lucide-react'

export const ROLES = { admin: 'Administrator', teacher: "O'qituvchi", student: 'Talaba' }

export const errorText = (err) => {
  const code = err?.code || ''
  if (code.includes('permission-denied') || code.includes('unauthorized')) return "Bu amal uchun ruxsat yo'q"
  if (code.includes('email-already-in-use')) return "Bu email allaqachon ro'yxatdan o'tgan"
  if (code.includes('invalid-email')) return "Email noto'g'ri yozilgan"
  if (code.includes('weak-password')) return "Parol kamida 6 ta belgidan iborat bo'lsin"
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return "Email yoki parol noto'g'ri"
  if (code.includes('too-many-requests')) return "Urinishlar ko'payib ketdi, birozdan keyin qayta urinib ko'ring"
  if (code.includes('network') || code.includes('unavailable')) return "Internet aloqasini tekshiring"
  return err?.message || 'Xatolik yuz berdi'
}

export const Spinner = ({ label = 'Yuklanmoqda...' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500">
    <Loader2 size={18} className="animate-spin" /> {label}
  </div>
)

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
)

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      className={`w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-xl p-0 backdrop:bg-gray-900/50`}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <button type="button" onClick={onClose} className="icon-btn" aria-label="Yopish"><X size={18} /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}

