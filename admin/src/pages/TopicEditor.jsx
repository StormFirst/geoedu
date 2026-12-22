import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'
import { ArrowLeft, FileText, Trash2, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { storage } from '../firebase'
import { useData } from '../data'
import { PageHeader, Spinner, errorText } from '../ui'
import { PLACEHOLDER_VIDEO } from './Topics'

const MAX_FILE = 100 * 1024 * 1024
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

// The course site reads the id after "watch?v=", so every YouTube link form is normalised to that.
export const normalizeVideo = (value) => {
  const text = value.trim()
  if (!text) return ''
  const id = text.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1]
  return id ? `https://www.youtube.com/watch?v=${id}` : null
}

export default function TopicEditor() {
  const { topicId } = useParams()
  const { allTopics } = useData()
  const topic = allTopics.find((t) => t.id === topicId)
  if (!topic) return <p>Mavzu topilmadi. <Link className="text-primary-600" to="/topics">Mavzularga qaytish</Link></p>
  return <Editor key={topicId} topic={topic} />
}

function Editor({ topic }) {
  const { saveTopic, removeTopicEdits, presentations, edits, tests } = useData()
  const navigate = useNavigate()
  const isEdited = edits.topics.some((t) => t.id === topic.id)
  const placeholder = topic.videoUrl?.includes(PLACEHOLDER_VIDEO)
  const [title, setTitle] = useState({ uz: '', ru: '', en: '', ...topic.title })
  const [video, setVideo] = useState(placeholder ? '' : topic.videoUrl || '')
  const [duration, setDuration] = useState(topic.duration || '')
  const [slides, setSlides] = useState(presentations[topic.id] || [])
  const [theory, setTheory] = useState(null)
  const [preview, setPreview] = useState(false)
  const [progress, setProgress] = useState(null)
  const [busy, setBusy] = useState(false)
  const originalTheory = useRef('')
  const theoryFailed = useRef(false)
  const [dirty, setDirty] = useState(false)
  const edit = (setter) => (value) => { setDirty(true); setter(value) }

  useEffect(() => {
    let active = true
    const load = async () => {
      let html = topic.theoryHtml
      if (html === undefined) {
        try {
          const res = await fetch(await getDownloadURL(ref(storage, `topics/${topic.id}.html`)))
          if (!res.ok) throw new Error(res.status)
          html = await res.text()
        } catch (err) {
          if (err?.code !== 'storage/object-not-found') theoryFailed.current = true
          html = topic.content?.uz || ''
        }
      }
      if (!active) return
      originalTheory.current = html
      setTheory(html)
    }
    load()
    return () => { active = false }
  }, [topic.id])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const leave = (e) => {
    if (dirty && !window.confirm("Saqlanmagan o'zgarishlar yo'qoladi. Chiqasizmi?")) e.preventDefault()
  }

  const upload = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['pdf', 'pptx'].includes(ext)) return toast.error('Faqat PDF yoki PPTX fayl yuklang')
    if (file.size > MAX_FILE) return toast.error('Fayl 100 MB dan oshmasin')
    if (ext === 'pptx' && file.size > 25 * 1024 * 1024) toast("25 MB dan katta PPTX saytda ko'rinmaydi, faqat yuklab olinadi. PDF qilib yuklash yaxshiroq.", { duration: 7000 })
    setProgress(0)
    try {
      const target = ref(storage, `presentations/${topic.id}-${Date.now()}.${ext}`)
      const task = uploadBytesResumable(target, file, { contentType: ext === 'pdf' ? 'application/pdf' : PPTX })
      task.on('state_changed', (s) => setProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)))
      await task
      const url = await getDownloadURL(target)
      edit(setSlides)((prev) => [...prev, {
        num: Date.now(), title: file.name.replace(/\.[^.]+$/, ''), size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        sizeBytes: file.size, url, originalName: file.name, type: ext,
      }])
      toast.success("Fayl yuklandi. Endi o'zgarishlarni saqlang")
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setProgress(null)
    }
  }

  const save = async () => {
    if (!title.uz.trim()) return toast.error("O'zbekcha nomni kiriting")
    const videoUrl = normalizeVideo(video)
    if (videoUrl === null) return toast.error("YouTube havolasi noto'g'ri")
    const data = {
      subjectId: topic.subjectId,
      title: Object.fromEntries(Object.entries(title).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v)),
      duration: duration.trim(),
      presentations: slides,
    }
    // An untouched placeholder stays as it is; it is not copied into the edits.
    if (videoUrl || !placeholder) data.videoUrl = videoUrl
    if (theory !== originalTheory.current) data.theoryHtml = theory
    if (data.theoryHtml && new Blob([data.theoryHtml]).size > 900_000) return toast.error('Nazariya matni juda katta (900 KB dan oshmasin). Rasmlarni matn ichiga joylamang.')
    setBusy(true)
    try {
      await saveTopic(topic.id, data)
      if (data.theoryHtml !== undefined) originalTheory.current = data.theoryHtml
      setVideo(videoUrl)
      setDirty(false)
      toast.success('Saqlandi')
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    const question = topic.custom
      ? "Bu mavzu testi bilan birga o'chiriladi. Buni qaytarib bo'lmaydi. Davom etasizmi?"
      : "Mavzudagi barcha tahrirlar o'chib, dastlabki holatga qaytadi. Davom etasizmi?"
    if (!window.confirm(question)) return
    setBusy(true)
    try {
      await removeTopicEdits(topic.id, topic.custom)
      toast.success(topic.custom ? "Mavzu o'chirildi" : 'Dastlabki holat tiklandi')
      navigate('/topics')
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/topics" onClick={leave} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3"><ArrowLeft size={15} /> Mavzular</Link>
      <PageHeader title={topic.title.uz}>
        <Link to={`/tests/${topic.id}`} onClick={leave} className="btn-secondary"><FileText size={16} /> {tests[topic.id] ? 'Testi' : "Test qo'shish"}</Link>
        <button onClick={save} disabled={busy || progress !== null || theory === null} className="btn-primary">{busy ? 'Saqlanmoqda...' : 'Saqlash'}</button>
      </PageHeader>

      <div className="space-y-6">
        <section className="card p-5 grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><label className="label" htmlFor="uz">Nomi (o'zbekcha)</label><input id="uz" className="input" value={title.uz} onChange={(e) => edit(setTitle)({ ...title, uz: e.target.value })} /></div>
          <div><label className="label" htmlFor="ru">Nomi (ruscha)</label><input id="ru" className="input" value={title.ru} onChange={(e) => edit(setTitle)({ ...title, ru: e.target.value })} /></div>
          <div><label className="label" htmlFor="en">Nomi (inglizcha)</label><input id="en" className="input" value={title.en} onChange={(e) => edit(setTitle)({ ...title, en: e.target.value })} /></div>
          <div>
            <label className="label" htmlFor="video">YouTube video havolasi</label>
            <input id="video" className="input" placeholder="https://www.youtube.com/watch?v=..." value={video} onChange={(e) => edit(setVideo)(e.target.value)} />
            {placeholder && !video && <p className="text-xs text-amber-700 mt-1">Hozir mavzuga aloqasi yo'q vaqtinchalik video turibdi.</p>}
          </div>
          <div><label className="label" htmlFor="dur">Davomiyligi</label><input id="dur" className="input" value={duration} onChange={(e) => edit(setDuration)(e.target.value)} /></div>
        </section>

        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-semibold">Taqdimotlar</h2>
              <p className="text-xs text-gray-500 mt-0.5">PDF tavsiya qilinadi: saytda eng ishonchli ochiladi</p>
            </div>
            <label className={`btn-secondary cursor-pointer ${progress !== null ? 'pointer-events-none opacity-60' : ''}`}>
              <Upload size={16} /> {progress === null ? 'Fayl yuklash' : `Yuklanmoqda ${progress}%`}
              <input type="file" accept=".pdf,.pptx" className="sr-only" onChange={upload} disabled={progress !== null} />
            </label>
          </div>
          {slides.length === 0 ? <p className="text-sm text-gray-500">Taqdimot yo'q.</p> : (
            <ul className="divide-y divide-gray-100">
              {slides.map((s, i) => (
                <li key={s.url} className="flex items-center gap-3 py-2">
                  <input aria-label="Taqdimot nomi" className="input" value={s.title} onChange={(e) => edit(setSlides)(slides.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                  <a href={s.url} target="_blank" rel="noreferrer" className="shrink-0 text-sm text-primary-600 hover:underline">{s.size}</a>
                  <button onClick={() => edit(setSlides)(slides.filter((_, j) => j !== i))} className="icon-btn" aria-label="Ro'yxatdan olib tashlash"><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Nazariya matni (HTML)</h2>
            <button onClick={() => setPreview(!preview)} className="btn-secondary">{preview ? 'Tahrirlash' : "Ko'rinishi"}</button>
          </div>
          {theoryFailed.current && <p className="text-sm text-amber-700 mb-3">To'liq matnni ombordan yuklab bo'lmadi, qisqa matn ko'rsatilyapti. Matnni o'zgartirishdan oldin sahifani yangilang.</p>}
          {theory === null ? <Spinner /> : preview ? (
            <iframe title="Nazariya ko'rinishi" sandbox="" srcDoc={`<style>body{font:16px/1.6 system-ui;margin:16px;color:#111827}img{max-width:100%}</style>${theory}`} className="w-full h-[32rem] rounded-lg border border-gray-200" />
          ) : (
            <textarea aria-label="Nazariya matni" spellCheck={false} className="input h-[32rem] font-mono text-xs leading-relaxed" value={theory} onChange={(e) => edit(setTheory)(e.target.value)} />
          )}
        </section>

        {(isEdited || topic.custom) && (
          <button onClick={reset} disabled={busy} className="btn-danger">{topic.custom ? "Mavzuni o'chirish" : 'Dastlabki holatga qaytarish'}</button>
        )}
      </div>
    </>
  )
}
