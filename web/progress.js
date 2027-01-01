function initProgress(store, navigate, schedule) {
  const panel = $('#progressPanel'),
    next = $('#nextStudy')
  const dateLabel = (date) => date.toLocaleDateString('en-GB', { dateStyle: 'medium' })
  function dueLabel(day) {
    if (day === localDay()) return 'Today'
    return (day < localDay() ? 'Overdue · ' : '') + dateLabel(new Date(day + 'T12:00'))
  }
  function record(attempt) {
    store.set('attempts', [attempt, ...store.get('attempts')].slice(0, 100))
    suggestion()
  }
  function suggestion() {
    const [plan] = studyPlan(store.get('attempts'))
    next.hidden = !plan
    next.replaceChildren()
    if (!plan) return
    const row = add(next, 'article', '')
    row.className = 'row'
    add(row, 'b', 'Next practice · ' + plan.latest.title)
    add(row, 'span', dueLabel(plan.due))
    add(row, 'button', 'View plan →', () => navigate('progress'))
  }
  function render(study) {
    panel.replaceChildren()
    const history = store.get('attempts')
    const plans = studyPlan(history)
    const full = history.filter((a) => !a.review)
    const total = full.reduce((n, a) => n + a.total, 0)
    const correct = full.reduce((n, a) => n + a.correct, 0)
    add(panel, 'small', 'PROGRESS')
    add(panel, 'h1', 'Your study plan')
    if (!history.length) {
      add(panel, 'p', 'Complete a quiz to see when to practise again and which questions need attention.')
      add(panel, 'button', 'Choose a topic', () => {
        navigate('home')
        $('[data-mode=quiz]').click()
        $('#topics').scrollIntoView({ block: 'center' })
      }).className = 'primary'
      return
    }
    const stats = add(panel, 'div', '')
    stats.className = 'grid'
    for (const [name, value] of [
      ['Full quizzes', full.length],
      ['Accuracy', total ? Math.round((correct * 100) / total) + '%' : '—'],
      ['Due today or earlier', plans.filter((p) => p.due <= localDay()).length],
    ]) {
      const tile = add(stats, 'article', '')
      add(tile, 'small', name.toUpperCase())
      add(tile, 'strong', value)
    }
    add(
      panel,
      'p',
      'Full quizzes set your next level. Short retries appear in history and do not change your accuracy.',
    )
    for (const { latest, due, level, score, weak } of plans) {
      const row = add(panel, 'article', '')
      add(row, 'small', dueLabel(due).toUpperCase() + ' · ' + level.toUpperCase())
      add(row, 'h2', latest.title)
      add(
        row,
        'div',
        Math.round(score * 100) + '% on recent quizzes · Last score ' + latest.correct + ' / ' + latest.total,
      )
      if (weak) add(row, 'p', 'Review this question (missed ' + weak[1] + '×)\n' + weak[0])
      else add(row, 'p', 'Try recalling the key ideas without looking at your notes.')
      const actions = add(row, 'div', '')
      actions.className = 'row'
      add(actions, 'button', 'Practise', () => study.practice(latest)).className = 'primary'
      if (latest.source === 'library')
        add(actions, 'button', 'Prepare new quiz', () => study.prepare(latest.title))
      const addTask = add(actions, 'button', 'Add to planner', () => {
        if (schedule('Review ' + latest.title, due)) navigate('planner')
      })
      if (store.get('tasks').some((t) => !t.done && t.name === 'Review ' + latest.title && t.date === due)) {
        addTask.textContent = 'In planner'
        addTask.onclick = () => navigate('planner')
      }
    }
    add(panel, 'h2', 'Quiz history')
    for (const a of history) {
      const entry = add(panel, 'details', '')
      add(
        entry,
        'summary',
        a.title +
          ' · ' +
          a.correct +
          ' / ' +
          a.total +
          ' · ' +
          (a.review ? 'Retry' : a.level) +
          ' · ' +
          dateLabel(new Date(a.time)),
      )
      if (!a.missed.length) add(entry, 'p', 'All answers correct.')
      for (const miss of a.missed) {
        add(entry, 'p', miss.question)
        add(entry, 'b', 'You chose ' + miss.selected + ' · Correct answer: ' + miss.answer)
        if (miss.explanation) add(entry, 'p', miss.explanation)
        add(entry, 'button', 'Prepare tutor question', () =>
          study.prepareExplanation(miss.question, miss.selected, miss.answer),
        )
      }
    }
    add(panel, 'button', 'Clear quiz history', () => {
      if (!confirm('Clear quiz history and your study plan? Planner tasks will stay.')) return
      store.set('attempts', [])
      suggestion()
      render(study)
    })
  }
  suggestion()
  return { render, record, suggestion }
}
