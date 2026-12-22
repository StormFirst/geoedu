import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useData } from '../data'
import { Modal, PageHeader, errorText } from '../ui'

export const PLACEHOLDER_VIDEO = 'dQw4w9WgXcQ'

function AddTopic({ onClose }) {
  const { subjects, topics, saveTopic } = useData()
  const navigate = useNavigate()
  const [subjectId, setSubjectId] = useState(subjects[0].id)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setBusy(true)
    const id = `mavzu-${Date.now()}`
    try {
      await saveTopic(id, {
        custom: true, subjectId, title: { uz: title.trim() }, theoryHtml: '', videoUrl: '', duration: '50 daqiqa',
        order: Math.max(0, ...(topics[subjectId] || []).map((t) => t.order)) + 1,
      })
      navigate(`/topics/${id}`)
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Modal title="Yangi mavzu" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="t-sub">Fan</label>
          <select id="t-sub" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name.uz}</option>)}
          </select>
        </div>
        <div><label className="label" htmlFor="t-title">Mavzu nomi</label><input id="t-title" required className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <p className="text-xs text-gray-500">Mavzu fan oxiriga qo'shiladi va saytda darhol ko'rinadi.</p>
        <button disabled={busy} className="btn-primary w-full">Yaratish</button>
      </form>
    </Modal>
  )
}

export default function Topics() {
  const { subjects, topics, tests, presentations, edits } = useData()
  const [adding, setAdding] = useState(false)
  const edited = new Set(edits.topics.map((t) => t.id))

  return (
    <>
      <PageHeader title="Mavzular" subtitle="Nazariya, video va taqdimotlarni tahrirlash">
        <button onClick={() => setAdding(true)} className="btn-primary"><Plus size={16} /> Yangi mavzu</button>
      </PageHeader>
      <div className="space-y-8">
        {subjects.map((s) => (
          <section key={s.id}>
            <h2 className="font-semibold mb-3">{s.name.uz}</h2>
            <ul className="card divide-y divide-gray-100">
              {(topics[s.id] || []).map((t, i) => {
                const missing = [
                  (!t.videoUrl || t.videoUrl.includes(PLACEHOLDER_VIDEO)) && 'video',
                  !presentations[t.id]?.length && 'taqdimot',
                  !tests[t.id] && 'test',
                ].filter(Boolean)
                return (
                  <li key={t.id}>
                    <Link to={`/topics/${t.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
                      <span className="w-6 text-sm text-gray-400 tabular-nums">{i + 1}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium">{t.title.uz}</span>
                        <span className="block text-xs text-gray-500 mt-0.5">
                          {missing.length > 0 && <span className="text-amber-700">Yetishmaydi: {missing.join(', ')}</span>}
                          {missing.length > 0 && edited.has(t.id) && ' · '}
                          {edited.has(t.id) && 'Tahrirlangan'}
                        </span>
                      </span>
                      <ChevronRight size={16} className="text-gray-400" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
      {adding && <AddTopic onClose={() => setAdding(false)} />}
    </>
  )
}
