import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { SUBJECTS, TOPICS, TESTS } from '@data/mockData'
import { PRESENTATIONS } from '@data/presentationsData'
import { mergeContent } from '@data/mergeContent'
import { db } from './firebase'
import { useAuth } from './auth'

const DataContext = createContext(null)
const read = async (name) => (await getDocs(collection(db, name))).docs.map((d) => ({ ...d.data(), id: d.id }))

export function DataProvider({ children }) {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [edits, setEdits] = useState({ topics: [], tests: [] })
  const [status, setStatus] = useState('loading')

  const reload = useCallback(async () => {
    setStatus('loading')
    try {
      const [u, topics, tests] = await Promise.all([read('users'), read('content_topics'), read('content_tests')])
      setUsers(u)
      setEdits({ topics, tests })
      setStatus('ready')
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  const content = useMemo(() => mergeContent({ TOPICS, TESTS, PRESENTATIONS }, edits), [edits])

  const upsert = (kind, id, data) =>
    setEdits((prev) => ({
      ...prev,
      [kind]: [...prev[kind].filter((x) => x.id !== id), { ...prev[kind].find((x) => x.id === id), ...data, id }],
    }))
  const stamp = () => ({ updatedAt: serverTimestamp(), updatedBy: user.uid })

  const saveTopic = async (id, data) => {
    await setDoc(doc(db, 'content_topics', id), { ...data, ...stamp() }, { merge: true })
    upsert('topics', id, data)
  }
  const saveTest = async (id, data) => {
    await setDoc(doc(db, 'content_tests', id), { ...data, ...stamp() })
    upsert('tests', id, data)
  }
  // Built-in content cannot be deleted, only its edits: the original version comes back.
  const resetTest = async (id) => {
    await deleteDoc(doc(db, 'content_tests', id))
    setEdits((prev) => ({ ...prev, tests: prev.tests.filter((x) => x.id !== id) }))
  }
  const removeTopicEdits = async (id, withTest) => {
    const batch = writeBatch(db)
    batch.delete(doc(db, 'content_topics', id))
    if (withTest) batch.delete(doc(db, 'content_tests', id))
    await batch.commit()
    setEdits((prev) => ({
      topics: prev.topics.filter((x) => x.id !== id),
      tests: withTest ? prev.tests.filter((x) => x.id !== id) : prev.tests,
    }))
  }

  return (
    <DataContext.Provider
      value={{
        status, reload, users, setUsers, edits, subjects: SUBJECTS,
        topics: content.TOPICS, tests: content.TESTS, presentations: content.PRESENTATIONS,
        allTopics: Object.values(content.TOPICS).flat(),
        saveTopic, saveTest, resetTest, removeTopicEdits,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export const useData = () => useContext(DataContext)
