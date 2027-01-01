function hasText(value, max = 1200) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

function distinct(values) {
  return new Set(values.map((v) => String(v).trim().replace(/\s+/g, ' '))).size === values.length
}

// Older saved sessions may contain numeric options and no explanation.
function isQuiz(questions, generated = false) {
  if (!Array.isArray(questions) || !questions.length || questions.length > 30) return false
  if (generated && questions.length !== 5) return false
  const valid = questions.every((item) => {
    if (!hasText(item?.question) || !Array.isArray(item.options)) return false
    if (item.options.length < 2 || item.options.length > 8) return false
    if (!item.options.every((v) => hasText(v, 600) || Number.isFinite(v)) || !distinct(item.options))
      return false
    if ((generated || item.explanation !== undefined) && !hasText(item.explanation, 1600)) return false
    const index =
      typeof item.answer === 'string' && /^\d+$/.test(item.answer) ? Number(item.answer) : item.answer
    return Number.isInteger(index) && index >= 0 && index < item.options.length
  })
  return valid && distinct(questions.map((item) => item.question))
}

// Only fields used in the lesson may cross the provider and persistence boundaries.
function readLesson(mode, data, generated = false) {
  if (mode === 'tutor' && hasText(data?.tutor, 24000)) return { tutor: data.tutor }
  if (mode === 'quiz' && isQuiz(data?.quiz, generated)) {
    return {
      quiz: data.quiz.map(({ question, options, answer, explanation }) => ({
        question,
        options,
        answer: Number(answer),
        ...(explanation ? { explanation } : {}),
      })),
    }
  }
  if (mode === 'cards') {
    const cards = data?.cards
    if (!Array.isArray(cards) || !cards.length || cards.length > 30 || (generated && cards.length !== 5))
      return null
    if (!cards.every((card) => hasText(card?.front) && hasText(card.back, 2400))) return null
    if (!distinct(cards.map((card) => card.front))) return null
    return { cards: cards.map(({ front, back }) => ({ front, back })) }
  }
  return null
}

function createRound(questions, random = Math.random) {
  return questions.map(({ question, options, answer, explanation }) => {
    // Shuffle indices so the answer follows its option without editing the saved quiz.
    const order = options.map((_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      const swap = order[i]
      order[i] = order[j]
      order[j] = swap
    }
    return {
      question,
      explanation,
      options: order.map((i) => options[i]),
      answer: order.indexOf(Number(answer)),
      choice: null,
    }
  })
}

function roundResult(round) {
  const answered = round.filter((item) => item.choice !== null)
  const missed = answered.filter((item) => item.choice !== item.answer)
  return { answered: answered.length, correct: answered.length - missed.length, missed }
}

// Keep the browser script usable when opening index.html directly.
if (typeof module !== 'undefined') module.exports = { readLesson, isQuiz, createRound, roundResult }
