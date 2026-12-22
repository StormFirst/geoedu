import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useData } from '../data'
import { PageHeader } from '../ui'

export default function Tests() {
  const { subjects, topics, tests, users } = useData()
  const results = users.flatMap((u) => u.testResults || [])
  return (
    <>
      <PageHeader title="Testlar" subtitle="Har bir mavzuning bitta testi bor. Undan o'tgan talabaga keyingi mavzu ochiladi." />
      <div className="space-y-8">
        {subjects.map((s) => (
          <section key={s.id}>
            <h2 className="font-semibold mb-3">{s.name.uz}</h2>
            <ul className="card divide-y divide-gray-100">
              {(topics[s.id] || []).map((t, i) => {
                const test = tests[t.id]
                const own = test ? results.filter((r) => r.testId === test.id) : []
                const passed = own.filter((r) => r.passed).length
                return (
                  <li key={t.id}>
                    <Link to={`/tests/${t.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50">
                      <span className="w-6 text-sm text-gray-400 tabular-nums">{i + 1}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium">{t.title.uz}</span>
                        <span className="block text-xs text-gray-500 mt-0.5">
                          {test ? `${test.questions.length} savol · ${test.timeLimit} daqiqa · o'tish ${test.passingScore}%` : <span className="text-amber-700">Test yo'q</span>}
                          {own.length > 0 && ` · ${own.length} kishidan ${passed} tasi o'tgan`}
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
    </>
  )
}
