function initStudy(store, navigate, getConnection, onAttempt) {
  const out = $('#out'),
    input = $('#studyForm textarea')
  const modeButtons = document.querySelectorAll('[data-mode]')
  let mode = 'tutor'
  function selectMode(next) {
    mode = next
    for (const button of modeButtons) button.classList.toggle('selected', button.dataset.mode === mode)
  }
  for (const button of modeButtons) button.onclick = () => selectMode(button.dataset.mode)

  function levelFor(source, title) {
    const key = topicKey({ source, title })
    return studyPlan(store.get('attempts')).find((plan) => plan.key === key)?.level || 'standard'
  }
  function openTopic(lesson, format) {
    input.value = lesson.title
    show(builtInSession(lesson, format, levelFor('built-in', lesson.title)))
  }
  for (const lesson of lessons) {
    const tile = add($('#topics'), 'button', '', () => openTopic(lesson, mode))
    tile.className = 'tile'
    add(tile, 'i', lesson.icon)
    add(tile, 'b', lesson.title)
    add(tile, 'span', lesson.subject + '  ↗')
  }

  function showQuiz(panel, item, questions = item.data.quiz) {
    panel.replaceChildren()
    const review = questions !== item.data.quiz
    const round = createRound(questions)
    const label = review ? 'Review' : 'Quiz · ' + item.level
    if (item.level === 'guided' && item.data.tutor) {
      const help = add(panel, 'details', '')
      help.open = true
      add(help, 'summary', 'Quick refresher')
      add(help, 'p', item.data.tutor)
    }
    const status = add(
      panel,
      'p',
      label + ' · 0 of ' + round.length + ' answered · Choose one answer per question.',
    )
    function retry(items) {
      showQuiz(panel, item, items)
      out.scrollIntoView({ block: 'start' })
    }
    function updateScore() {
      const { answered, correct, missed } = roundResult(round)
      status.textContent =
        label + ' · ' + answered + ' of ' + round.length + ' answered · ' + correct + ' correct'
      if (answered !== round.length) return
      const results = add(panel, 'article', '')
      results.className = 'row results'
      add(results, 'strong', correct + ' / ' + round.length + ' correct')
      if (missed.length)
        add(results, 'button', 'Retry missed (' + missed.length + ')', () => retry(missed)).className =
          'primary'
      add(results, 'button', 'Restart quiz', () => retry(item.data.quiz))
      add(results, 'button', 'View progress', () => navigate('progress'))
      onAttempt(makeAttempt(item, round, review))
      results.scrollIntoView({ block: 'nearest' })
    }
    round.forEach((q, index) => {
      const box = add(panel, 'article', '')
      add(box, 'b', index + 1 + '. ' + q.question)
      const answers = add(box, 'div', '')
      answers.className = 'answers'
      q.options.forEach((option, i) =>
        add(answers, 'button', option, () => {
          if (q.choice !== null) return
          q.choice = i
          for (const button of answers.children) button.disabled = true
          answers.children[q.answer].className = 'right'
          const right = i === q.answer
          if (!right) answers.children[i].className = 'wrong'
          add(
            box,
            'p',
            right ? '✓ Correct!' : 'Your answer: ' + option + ' · Correct answer: ' + q.options[q.answer],
          )
          if (!right) {
            if (q.explanation) add(box, 'p', q.explanation).className = 'explanation'
            else
              add(box, 'button', 'Prepare tutor question', () =>
                prepareExplanation(q.question, option, q.options[q.answer]),
              )
          }
          updateScore()
        }),
      )
    })
    status.tabIndex = -1
    status.focus({ preventScroll: true })
  }

  function show(item) {
    navigate('home')
    selectMode(item.mode)
    out.replaceChildren()
    add(out, 'h2', item.title)
    if (item.mode === 'tutor') add(add(out, 'article', ''), 'p', item.data.tutor)
    if (item.mode === 'cards')
      for (const card of item.data.cards) {
        const detail = add(out, 'details', '')
        add(detail, 'summary', card.front)
        add(detail, 'p', card.back)
      }
    if (item.mode === 'quiz') showQuiz(add(out, 'div', ''), item)
    out.scrollIntoView({ behavior: 'smooth' })
  }
  function library() {
    const list = $('#saved')
    list.replaceChildren()
    add(list, 'h2', 'My library')
    const items = store.get('library')
    if (!items.length) add(list, 'p', 'Your AI study sessions will appear here on this device.')
    items.forEach((item, index) => {
      const row = add(list, 'article', '')
      add(row, 'button', item.mode + ' · ' + item.title, () => show(item))
      add(row, 'button', 'Remove', () => {
        store.set(
          'library',
          items.filter((_, i) => i !== index),
        )
        library()
      })
    })
  }
  store.onChange((key) => {
    if (key === 'library' && !$('#saved').hidden) library()
  })
  $('#studyForm').onsubmit = async (event) => {
    event.preventDefault()
    const topic = input.value.trim(),
      key = mode,
      start = $('#studyForm .primary')
    if (!topic || start.disabled) return
    const title = topic.slice(0, 90)
    const level = store.readFlag('groveAdapt') === 'yes' ? levelFor('library', title) : 'standard'
    start.disabled = true
    out.textContent = 'Preparing your study session…'
    try {
      if (location.protocol === 'file:') {
        out.textContent = 'Start the Grove server for AI lessons, or choose a built-in topic below.'
        return
      }
      const res = await fetch('/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, mode: key, level, connection: getConnection() }),
      })
      if (res.status === 503) {
        out.textContent = 'AI is off. Choose a built-in topic below or choose a provider in Settings.'
        return
      }
      if (!res.ok) throw Error()
      const data = readLesson(key, await res.json(), true)
      if (!data) throw Error()
      const item = { title, mode: key, data, level, source: 'library' }
      show(item)
      store.set('library', [item, ...store.get('library')].slice(0, 40))
    } catch {
      out.textContent = 'Could not generate a valid lesson. Check the provider or try a built-in topic.'
    } finally {
      start.disabled = false
    }
  }
  function practice(latest) {
    if (latest.source === 'built-in') {
      const lesson = lessons.find((item) => item.title === latest.title)
      if (lesson) return openTopic(lesson, 'quiz')
    } else {
      const item = store
        .get('library')
        .find((item) => item.mode === 'quiz' && topicKey(item) === topicKey(latest))
      if (item) return show(item)
    }
    prepare(latest.title)
  }
  function prepare(title) {
    navigate('home')
    selectMode('quiz')
    input.value = title
    input.focus()
    out.textContent = 'Check the topic, then choose Start to generate a new quiz.'
    $('#studyForm').scrollIntoView({ block: 'center' })
  }
  function prepareExplanation(question, selected, answer) {
    navigate('home')
    selectMode('tutor')
    input.value = [
      'Explain this question step by step.',
      question,
      'I chose ' + selected + '. The quiz says ' + answer + '.',
      'Check the reasoning and give me a similar example.',
    ].join('\n')
    out.textContent = 'Review this draft before sending. Choose Start to ask your configured AI tutor.'
    input.focus()
    $('#studyForm').scrollIntoView({ block: 'center' })
  }
  return { library, practice, prepare, prepareExplanation }
}
