import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useData } from '../data'
import { PageHeader, errorText } from '../ui'

const LANGS = { uz: "O'zbekcha", ru: 'Ruscha', en: 'Inglizcha' }
const newQuestion = () => ({ id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, question: { uz: '' }, options: { uz: ['', '', '', ''] }, correctAnswers: [], explanation: { uz: '' } })

export default function TestEditor() {
  const { topicId } = useParams()
  const { allTopics } = useData()
  const topic = allTopics.find((t) => t.id === topicId)
  if (!topic) return <p>Mavzu topilmadi. <Link className="text-primary-600" to="/tests">Testlarga qaytish</Link></p>
  return <Editor key={topicId} topic={topic} />
}

function Editor({ topic }) {
  const { tests, edits, saveTest, resetTest } = useData()
  const navigate = useNavigate()
  const test = tests[topic.id]
  const isEdited = edits.tests.some((t) => t.id === topic.id)
  const [timeLimit, setTimeLimit] = useState(test?.timeLimit ?? 15)
  const [passingScore, setPassingScore] = useState(test?.passingScore ?? 70)
  const [questions, setQuestions] = useState(() => structuredClone(test?.questions || [newQuestion()]))
  const [lang, setLang] = useState('uz')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (i, patch) => { setDirty(true); setQuestions(questions.map((q, j) => (j === i ? { ...q, ...patch } : q))) }
  const optionsOf = (q) => q.options.uz.map((_, i) => q.options[lang]?.[i] ?? '')

  const setOption = (i, oi, value) => {
    const q = questions[i]
    change(i, { options: { ...q.options, [lang]: optionsOf(q).map((o, j) => (j === oi ? value : o)) } })
  }
  const addOption = (i) => {
    const q = questions[i]
    change(i, { options: Object.fromEntries(Object.entries(q.options).map(([l, list]) => [l, [...list, '']])) })
  }
  const removeOption = (i, oi) => {
    const q = questions[i]
    change(i, {
      options: Object.fromEntries(Object.entries(q.options).map(([l, list]) => [l, list.filter((_, j) => j !== oi)])),
      correctAnswers: q.correctAnswers.filter((c) => c !== oi).map((c) => (c > oi ? c - 1 : c)),
    })
  }
  const toggleCorrect = (i, oi) => {
    const list = questions[i].correctAnswers
    change(i, { correctAnswers: list.includes(oi) ? list.filter((c) => c !== oi) : [...list, oi].sort((a, b) => a - b) })
  }

  const save = async () => {
    const time = Number(timeLimit), pass = Number(passingScore)
    if (!Number.isInteger(time) || time < 1 || time > 300) return toast.error("Vaqt 1–300 daqiqa bo'lsin")
    if (!Number.isInteger(pass) || pass < 1 || pass > 100) return toast.error("O'tish foizi 1–100 bo'lsin")
    if (!questions.length) return toast.error("Kamida bitta savol qo'shing")
    for (const [i, q] of questions.entries()) {
      const fail = (text) => toast.error(`${i + 1}-savol: ${text}`)
      if (!q.question.uz?.trim()) return fail("o'zbekcha matn yo'q")
      if (q.options.uz.length < 2 || q.options.uz.some((o) => !o.trim())) return fail("o'zbekcha variantlarni to'ldiring")
      if (!q.correctAnswers.length) return fail("to'g'ri javobni belgilang")
      for (const l of ['ru', 'en']) {
        const list = q.options[l]
        if (list?.some((o) => o.trim()) && list.some((o) => !o.trim())) return fail(`${LANGS[l].toLowerCase()} variantlar chala`)
      }
    }
    const clean = questions.map((q) => ({
      ...q,
      // Empty translations are dropped so that the site falls back to Uzbek.
      question: Object.fromEntries(Object.entries(q.question).filter(([, v]) => v.trim())),
      explanation: Object.fromEntries(Object.entries(q.explanation || {}).filter(([, v]) => v.trim())),
      options: Object.fromEntries(Object.entries(q.options).filter(([, list]) => list.every((o) => o.trim()))),
      type: q.correctAnswers.length > 1 ? 'multiple' : 'single',
    }))
    setBusy(true)
    try {
      await saveTest(topic.id, { timeLimit: time, passingScore: pass, questions: clean })
      setDirty(false)
      toast.success('Test saqlandi')
    } catch (err) {
      toast.error(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    if (!window.confirm(topic.custom ? "Test o'chiriladi. Buni qaytarib bo'lmaydi. Davom etasizmi?" : "Testdagi barcha tahrirlar o'chib, dastlabki savollar qaytadi. Davom etasizmi?")) return
    setBusy(true)
    try {
      await resetTest(topic.id)
      toast.success(topic.custom ? "Test o'chirildi" : 'Dastlabki test tiklandi')
      navigate('/tests')
    } catch (err) {
      toast.error(errorText(err))
      setBusy(false)
    }
  }

  return (
    <>
      <Link to="/tests" onClick={(e) => { if (dirty && !window.confirm("Saqlanmagan o'zgarishlar yo'qoladi. Chiqasizmi?")) e.preventDefault() }} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3"><ArrowLeft size={15} /> Testlar</Link>
      <PageHeader title={topic.title.uz} subtitle={`${questions.length} ta savol`}>
        <button onClick={save} disabled={busy} className="btn-primary">{busy ? 'Saqlanmoqda...' : 'Saqlash'}</button>
      </PageHeader>

      <div className="card p-5 mb-6 flex flex-wrap gap-4">
        <div className="w-36"><label className="label" htmlFor="time">Vaqt (daqiqa)</label><input id="time" type="number" min="1" className="input" value={timeLimit} onChange={(e) => { setDirty(true); setTimeLimit(e.target.value) }} /></div>
        <div className="w-36"><label className="label" htmlFor="pass">O'tish foizi</label><input id="pass" type="number" min="1" max="100" className="input" value={passingScore} onChange={(e) => { setDirty(true); setPassingScore(e.target.value) }} /></div>
        <div className="w-44"><label className="label" htmlFor="lang">Savollar tili</label><select id="lang" className="input" value={lang} onChange={(e) => setLang(e.target.value)}>{Object.entries(LANGS).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></div>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => (
          <section key={q.id} className="card p-5">
            <div className="flex items-start gap-3">
              <span className="pt-2 text-sm font-semibold text-gray-500 tabular-nums">{i + 1}.</span>
              <textarea aria-label={`${i + 1}-savol matni`} rows={2} className="input" placeholder={lang === 'uz' ? 'Savol matni' : q.question.uz} value={q.question[lang] || ''} onChange={(e) => change(i, { question: { ...q.question, [lang]: e.target.value } })} />
              <button onClick={() => { if (window.confirm(`${i + 1}-savol o'chirilsinmi?`)) { setDirty(true); setQuestions(questions.filter((_, j) => j !== i)) } }} className="icon-btn" aria-label={`${i + 1}-savolni o'chirish`}><Trash2 size={16} /></button>
            </div>
            <div className="ml-7 mt-3 space-y-2">
              <p className="text-xs text-gray-500">To'g'ri javob(lar)ni belgilang</p>
              {optionsOf(q).map((o, oi) => (
                <div key={oi} className="flex items-center gap-3">
                  <input type="checkbox" aria-label={`${oi + 1}-variant to'g'ri`} className="w-4 h-4 accent-green-600" checked={q.correctAnswers.includes(oi)} onChange={() => toggleCorrect(i, oi)} />
                  <input aria-label={`${oi + 1}-variant`} className="input" placeholder={lang === 'uz' ? `${oi + 1}-variant` : q.options.uz[oi]} value={o} onChange={(e) => setOption(i, oi, e.target.value)} />
                  <button disabled={q.options.uz.length <= 2} onClick={() => removeOption(i, oi)} className="icon-btn" aria-label={`${oi + 1}-variantni o'chirish`}><X size={15} /></button>
                </div>
              ))}
              {q.options.uz.length < 8 && <button onClick={() => addOption(i)} className="text-sm text-primary-600 hover:underline">+ Variant qo'shish</button>}
              <textarea aria-label="Izoh" rows={2} className="input mt-2" placeholder="Javob izohi (ixtiyoriy)" value={q.explanation?.[lang] || ''} onChange={(e) => change(i, { explanation: { ...q.explanation, [lang]: e.target.value } })} />
            </div>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mt-6">
        <button onClick={() => { setDirty(true); setQuestions([...questions, newQuestion()]) }} className="btn-secondary"><Plus size={16} /> Savol qo'shish</button>
        {isEdited && <button onClick={reset} disabled={busy} className="btn-danger">{topic.custom ? "Testni o'chirish" : 'Dastlabki testga qaytarish'}</button>}
      </div>
    </>
  )
}
