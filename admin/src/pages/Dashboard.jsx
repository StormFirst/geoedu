import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { useData } from '../data'
import { PageHeader } from '../ui'

const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null)

export default function Dashboard() {
  const { users, subjects, topics, tests, allTopics, reload } = useData()
  const students = users.filter((u) => (u.role || 'student') === 'student')
  const results = students.flatMap((u) => u.testResults || [])
  const avg = average(results.map((r) => r.score || 0))

  const stats = [
    { label: 'Talabalar', value: students.length, to: '/users' },
    { label: "Admin va o'qituvchilar", value: users.length - students.length, to: '/users' },
    { label: 'Mavzular', value: allTopics.length, to: '/topics' },
    { label: 'Topshirilgan testlar', value: results.length, to: '/tests' },
    { label: "O'rtacha test natijasi", value: avg === null ? '—' : `${avg}%`, to: '/tests' },
  ]

  const subjectRows = subjects.map((s) => {
    const list = topics[s.id] || []
    const ids = new Set(list.map((t) => t.id))
    const done = average(students.map((u) => list.length ? ((u.completedTopics || []).filter((id) => ids.has(id)).length / list.length) * 100 : 0))
    return { id: s.id, name: s.name.uz, count: list.length, done: done ?? 0 }
  })

  const hardest = Object.values(tests)
    .map((test) => {
      const own = results.filter((r) => r.testId === test.id)
      return { test, count: own.length, avg: average(own.map((r) => r.score || 0)) }
    })
    .filter((x) => x.count)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 5)

  const newest = [...users].sort((a, b) => (b.joinDate || '').localeCompare(a.joinDate || '')).slice(0, 5)

  return (
    <>
      <PageHeader title="Umumiy holat" subtitle="Raqamlar bazadagi haqiqiy ma'lumotlardan hisoblanadi">
        <button onClick={reload} className="btn-secondary"><RefreshCw size={16} /> Yangilash</button>
      </PageHeader>

      <div className="card grid grid-cols-2 lg:grid-cols-5 mb-6 overflow-hidden">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="p-5 hover:bg-gray-50">
            <p className="text-2xl font-bold tabular-nums">{s.value}</p>
            <p className="text-sm text-gray-500 mt-1">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="card p-5">
          <h2 className="font-semibold mb-4">Fanlar bo'yicha o'zlashtirish</h2>
          <div className="space-y-4">
            {subjectRows.map((s) => (
              <div key={s.id}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span>{s.name} <span className="text-gray-500">({s.count} mavzu)</span></span>
                  <span className="font-medium tabular-nums">{s.done}%</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full bg-primary-600 rounded-full" style={{ width: `${s.done}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold mb-4">Eng qiyin testlar</h2>
          {hardest.length === 0 ? (
            <p className="text-sm text-gray-500">Hali test topshirilmagan.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {hardest.map(({ test, count, avg: score }) => (
                <li key={test.id}>
                  <Link to={`/tests/${test.topicId}`} className="flex justify-between gap-4 py-2.5 text-sm hover:text-primary-700">
                    <span className="truncate">{test.title.uz}</span>
                    <span className="shrink-0 text-gray-500 tabular-nums">{score}% · {count} natija</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="font-semibold mb-3">Yangi foydalanuvchilar</h2>
          <ul className="divide-y divide-gray-100">
            {newest.map((u) => (
              <li key={u.id} className="flex justify-between gap-4 py-2.5 text-sm">
                <span className="truncate">{u.name || u.email || u.id}</span>
                <span className="shrink-0 text-gray-500">{u.joinDate || '—'}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
