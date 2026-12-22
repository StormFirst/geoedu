import { collection, getDocs } from 'firebase/firestore'
import { db, isDemoMode } from '../firebase/config'
import { TOPICS, TESTS } from './mockData'
import { PRESENTATIONS } from './presentationsData'
import { mergeContent } from './mergeContent'

const CACHE_KEY = 'geogatacademy_content_edits'
const TIMEOUT_MS = 4000

const readDocs = async (name) => {
  const snap = await getDocs(collection(db, name))
  return snap.docs.map((d) => {
    const { updatedAt, updatedBy, ...data } = d.data()
    return { ...data, id: d.id }
  })
}

const readCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY))
  } catch {
    return null
  }
}

async function fetchEdits() {
  const [topics, tests] = await Promise.all([readDocs('content_topics'), readDocs('content_tests')])
  const edits = { topics, tests }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(edits))
  } catch {
    // Storage full: the site still works, only the offline copy is missing.
  }
  return edits
}

// Must finish before the pages are imported: some of them derive lists from this data on import.
// If Firestore is slow or unavailable, the last known edits (or the built-in content) are used.
export async function loadContent() {
  if (isDemoMode || !db) return
  let edits
  try {
    edits = await Promise.race([
      fetchEdits(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT_MS)),
    ])
  } catch (err) {
    console.warn('Content edits could not be loaded:', err)
    edits = readCache()
  }
  if (!edits) return
  try {
    const merged = mergeContent({ TOPICS, TESTS, PRESENTATIONS }, edits)
    Object.assign(TOPICS, merged.TOPICS)
    Object.assign(TESTS, merged.TESTS)
    Object.assign(PRESENTATIONS, merged.PRESENTATIONS)
  } catch (err) {
    console.error('Content edits could not be applied:', err)
  }
}
