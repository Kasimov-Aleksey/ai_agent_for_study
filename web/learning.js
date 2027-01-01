function localDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

function topicKey({ source, title }) {
  return source + '|' + title.trim().toLowerCase().replace(/\s+/g, ' ')
}

function makeAttempt(item, round, review, time = Date.now()) {
  const missed = round
    .filter((q) => q.choice !== q.answer)
    .map((q) => ({
      question: q.question,
      selected: String(q.options[q.choice]),
      answer: String(q.options[q.answer]),
      explanation: q.explanation || '',
    }))
  return {
    title: item.title,
    source: item.source,
    level: item.level,
    time,
    review,
    correct: round.length - missed.length,
    total: round.length,
    missed,
  }
}

// Full attempts are newest first. A one-question retry must not count as mastery.
function studyPlan(attempts) {
  const topics = new Map()
  for (const attempt of attempts) {
    if (attempt.review) continue
    const key = topicKey(attempt)
    if (!topics.has(key)) topics.set(key, [])
    topics.get(key).push(attempt)
  }
  const plans = []
  for (const [key, history] of topics) {
    const latest = history[0]
    const recent = history.slice(0, 3)
    const score = recent.reduce((n, r) => n + r.correct, 0) / recent.reduce((n, r) => n + r.total, 0)
    const strong = recent.length >= 2 && recent.slice(0, 2).every((r) => r.correct / r.total >= 0.8)
    const level =
      latest.correct / latest.total < 0.6 || score < 0.6 ? 'guided' : strong ? 'challenge' : 'standard'
    const days = latest.missed.length ? 1 : strong ? 7 : 3
    const due = new Date(latest.time)
    due.setDate(due.getDate() + days)
    const misses = new Map()
    for (const result of recent) {
      for (const { question } of result.missed) misses.set(question, (misses.get(question) || 0) + 1)
    }
    const weak = [...misses].sort((a, b) => b[1] - a[1])[0]
    plans.push({ key, latest, level, due: localDay(due), score, weak })
  }
  return plans.sort((a, b) => a.due.localeCompare(b.due) || a.score - b.score)
}

function builtInSession(lesson, mode, level) {
  const quiz = level === 'challenge' ? [...lesson.quiz, lesson.challenge] : lesson.quiz
  const cards = quiz.map((item) => ({ front: item.question, back: item.options[item.answer] }))
  return { title: lesson.title, mode, source: 'built-in', level, data: { tutor: lesson.tutor, cards, quiz } }
}

if (typeof module !== 'undefined')
  module.exports = { localDay, topicKey, makeAttempt, studyPlan, builtInSession }
