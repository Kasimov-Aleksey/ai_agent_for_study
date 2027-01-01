import test from 'node:test'
import assert from 'node:assert/strict'
import { makeAttempt, studyPlan, builtInSession } from '../web/learning.js'
import { taskStatus } from '../web/planner.js'
import { lessons } from '../web/lessons.js'
import { isQuiz, createRound, readLesson } from '../web/quiz.js'
import { readRecords, readSnapshot, validDay } from '../web/records.js'

const time = new Date(2028, 1, 28, 23, 55).getTime()
function attempt(errors, review = false, index = 0) {
  const item = builtInSession(lessons[index], 'quiz', 'standard')
  const round = createRound(item.data.quiz, () => 0)
  round.forEach((q, i) => (q.choice = i < errors ? (q.answer + 1) % 3 : q.answer))
  return makeAttempt(item, round, review, time)
}

test('all built-in levels have playable questions, cards and reasons for mistakes', () => {
  assert.ok(lessons.length >= 6)
  for (const lesson of lessons)
    for (const level of ['guided', 'standard', 'challenge']) {
      const { data } = builtInSession(lesson, 'quiz', level)
      assert.equal(isQuiz(data.quiz), true)
      assert.equal(data.quiz.length, level === 'challenge' ? 4 : 3)
      assert.equal(data.cards.length, data.quiz.length)
      assert.ok(data.quiz.every((q) => q.explanation?.trim()))
    }
})
test('feedback follows the shuffled question through a retry', () => {
  const result = attempt(1)
  assert.equal(result.missed[0].answer, 'Oxygen')
  assert.equal(result.missed[0].explanation, lessons[0].quiz[0].explanation)
  assert.notEqual(result.missed[0].selected, result.missed[0].answer)
})
test('failed attempts get a refresher and a next-day plan across leap day', () => {
  const [plan] = studyPlan([attempt(0, true), attempt(2), attempt(1)])
  assert.equal(plan.level, 'guided')
  assert.equal(plan.due, '2028-02-29')
  assert.equal(plan.score, 0.5)
  assert.equal(plan.weak[1], 2)
})
test('two strong full quizzes unlock a challenge, retries alone do not', () => {
  const [basic] = studyPlan([attempt(0, true), attempt(0)])
  assert.equal(basic.level, 'standard')
  assert.equal(basic.due, '2028-03-02')
  const [advanced] = studyPlan([attempt(0), attempt(0, true), attempt(0)])
  assert.equal(advanced.level, 'challenge')
  assert.equal(advanced.due, '2028-03-06')
})
test('plan puts earlier reviews first and keeps different topics separate', () => {
  const plans = studyPlan([attempt(0), attempt(2, false, 1)])
  assert.deepEqual(
    plans.map((p) => p.latest.title),
    [lessons[1].title, lessons[0].title],
  )
})
test('planner handles real dates and gives completed tasks precedence', () => {
  assert.equal(validDay('2028-02-29'), true)
  assert.equal(validDay('2027-02-29'), false)
  const day = '2027-01-01'
  for (const [date, status] of [
    ['2026-12-31', 'Overdue'],
    [day, 'Today'],
    ['2027-01-02', 'Upcoming'],
  ]) {
    assert.equal(taskStatus({ date, done: false }, day), status)
    assert.equal(taskStatus({ date, done: true }, day), 'Completed')
  }
})
test('corrupt entries are isolated and backups reject invalid records', () => {
  let warnings = 0
  const warn = () => warnings++
  const record = attempt(1)
  assert.deepEqual(readRecords('attempts', [null, record, { ...record, correct: 30 }], warn), [record])
  assert.deepEqual(
    readRecords('tasks', [{ id: 'x', name: 'Task', date: '2028-02-30', done: false }], warn),
    [],
  )
  assert.deepEqual(readRecords('sessions', {}, warn), [])
  assert.equal(readRecords('timer', { left: -1, minutes: 5, end: 0 }, warn), null)
  assert.equal(warnings, 4)
  assert.throws(() => readSnapshot({ tasks: [] }))
})
test('generated lessons require five unique entries and quiz explanations, legacy sessions still load', () => {
  const old = { question: 'Choose', options: ['x', 'y'], answer: '0' }
  const quiz = Array.from({ length: 5 }, (_, i) => ({
    ...old,
    question: 'Question ' + i,
    explanation: 'Reason ' + i,
  }))
  assert.ok(readLesson('quiz', { quiz: [old] }))
  assert.equal(readLesson('quiz', { quiz: [old] }, true), null)
  assert.ok(readLesson('quiz', { quiz }, true))
  for (const patch of [
    { options: ['a', ' a '] },
    { answer: 6 },
    { explanation: '' },
    { question: 'Question 2' },
  ]) {
    assert.equal(readLesson('quiz', { quiz: [{ ...quiz[0], ...patch }, ...quiz.slice(1)] }, true), null)
  }
  assert.equal(readLesson('tutor', { tutor: '   ' }), null)
  assert.equal(readLesson('cards', { cards: [{ front: 'Q', back: 2 }] }), null)
  assert.deepEqual(readLesson('tutor', { tutor: 'Hello', key: 'private' }), { tutor: 'Hello' })
})
