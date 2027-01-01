// The same checks run on browser data, imported backups, and SQLite writes.
const parseLesson = typeof module === 'undefined' ? readLesson : require('./quiz.js').readLesson
const storageKeys = {
  tasks: 'groveTasks',
  sessions: 'groveSessions',
  timer: 'grove.timer',
  library: 'grove',
  attempts: 'grove.attempts',
  theme: 'groveTheme',
}
const levels = ['guided', 'standard', 'challenge']
function validText(value, max) {
  return typeof value === 'string' && !!value.trim() && value.length <= max
}
function timestamp(value) {
  return Number.isSafeInteger(value) && value > 0 && value < 253402300800000
}
function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value
}
function taskRecord(task) {
  if (
    !validText(task?.id, 100) ||
    !validText(task.name, 160) ||
    !validDay(task.date) ||
    typeof task.done !== 'boolean'
  )
    return null
  const { id, name, date, done, remind = '' } = task
  if (
    remind !== '' &&
    (typeof remind !== 'string' ||
      !validDay(remind.slice(0, 10)) ||
      !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(remind))
  )
    return null
  return { id, name, date, done, remind }
}
function libraryRecord(item) {
  if (!validText(item?.title, 90)) return null
  const data = parseLesson(item.mode, item.data)
  if (!data) return null
  return {
    title: item.title,
    source: 'library',
    mode: item.mode,
    level: levels.includes(item.level) ? item.level : 'standard',
    data,
  }
}
function attemptRecord(record) {
  if (!validText(record?.title, 90) || !timestamp(record.time)) return null
  const { source, title, time, level, review, total, correct, missed } = record
  if (!['built-in', 'library'].includes(source) || !levels.includes(level) || typeof review !== 'boolean')
    return null
  if (
    !Number.isInteger(total) ||
    total < 1 ||
    total > 30 ||
    !Number.isInteger(correct) ||
    correct < 0 ||
    correct > total
  )
    return null
  if (
    !Array.isArray(missed) ||
    missed.length !== total - correct ||
    !missed.every(
      (q) =>
        validText(q?.question, 1200) &&
        validText(q.selected, 600) &&
        validText(q.answer, 600) &&
        typeof q.explanation === 'string' &&
        q.explanation.length <= 1600,
    )
  )
    return null
  return {
    source,
    title,
    time,
    level,
    review,
    total,
    correct,
    missed: missed.map(({ question, selected, answer, explanation }) => ({
      question,
      selected,
      answer,
      explanation,
    })),
  }
}
const rowReaders = {
  tasks: taskRecord,
  library: libraryRecord,
  attempts: attemptRecord,
  sessions: (v) => (timestamp(v) ? v : null),
}
function readRecords(key, value, invalid) {
  if (key === 'theme') {
    if (value === 'dark' || value === 'light') return value
    invalid()
    return 'light'
  }
  if (key === 'timer') {
    if (value === null) return null
    const { minutes, left, end } = value || {}
    if (
      [5, 25].includes(minutes) &&
      Number.isInteger(left) &&
      left >= 0 &&
      left <= minutes * 60 &&
      (end === 0 || timestamp(end))
    )
      return { minutes, left, end }
    invalid()
    return null
  }
  if (!Array.isArray(value)) {
    invalid()
    return []
  }
  let valid = value.map(rowReaders[key]).filter((v) => v !== null)
  if (key === 'tasks') {
    const seen = new Set()
    valid = valid.filter((task) => {
      if (seen.has(task.id)) return false
      seen.add(task.id)
      return true
    })
  }
  if (key === 'attempts') valid = valid.slice(0, 100)
  if (key === 'library') valid = valid.slice(0, 40)
  if (valid.length !== value.length) invalid()
  return valid
}
function readSnapshot(input) {
  const result = {}
  for (const key of Object.keys(storageKeys)) {
    result[key] = readRecords(key, input?.[key], () => {
      throw Error('Invalid ' + key)
    })
  }
  return result
}
if (typeof module !== 'undefined')
  module.exports = { storageKeys, readRecords, readSnapshot, levels, validDay }
