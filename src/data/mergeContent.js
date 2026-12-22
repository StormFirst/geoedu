// Combines the built-in course content with edits made in the admin app.
// Edits live in Firestore: `content_topics/{topicId}` and `content_tests/{topicId}`.
// Shared by the main site and the admin app, so keep it free of dependencies.

const TOPIC_FIELDS = ['title', 'videoUrl', 'videoDuration', 'duration', 'theoryHtml', 'order']

export function mergeContent({ TOPICS, TESTS, PRESENTATIONS }, { topics = [], tests = [] }) {
  const mergedTopics = Object.fromEntries(Object.entries(TOPICS).map(([k, list]) => [k, list.map((t) => ({ ...t }))]))
  const presentations = { ...PRESENTATIONS }
  const mergedTests = { ...TESTS }

  for (const edit of topics) {
    const list = mergedTopics[edit.subjectId]
    if (!list) continue
    let topic = list.find((t) => t.id === edit.id)
    if (!topic) {
      if (!edit.custom) continue
      topic = { id: edit.id, subjectId: edit.subjectId, custom: true, content: {}, hasPractical: false, difficulty: 'beginner' }
      list.push(topic)
    }
    for (const field of TOPIC_FIELDS) {
      if (edit[field] !== undefined) topic[field] = edit[field]
    }
    if (edit.presentations) presentations[edit.id] = edit.presentations
  }
  for (const list of Object.values(mergedTopics)) list.sort((a, b) => a.order - b.order)

  const allTopics = Object.values(mergedTopics).flat()
  for (const edit of tests) {
    const topic = allTopics.find((t) => t.id === edit.id)
    // A test without questions would lock every following topic.
    if (!topic || !edit.questions?.length) continue
    const builtIn = TESTS[edit.id]
    mergedTests[edit.id] = {
      id: `test-${edit.id}`,
      topicId: edit.id,
      subjectId: topic.subjectId,
      title: { uz: `${topic.title.uz} bo'yicha test` },
      ...builtIn,
      timeLimit: edit.timeLimit,
      passingScore: edit.passingScore,
      questions: edit.questions,
    }
  }
  for (const topic of allTopics) topic.hasTest = Boolean(mergedTests[topic.id])

  return { TOPICS: mergedTopics, TESTS: mergedTests, PRESENTATIONS: presentations }
}
