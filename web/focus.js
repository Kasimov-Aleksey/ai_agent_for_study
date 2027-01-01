function initFocus(store) {
  const fresh = (minutes) => ({ minutes, left: minutes * 60, end: 0 })
  let timer = store.get('timer') || fresh(25)
  function persist() {
    store.set('timer', timer)
  }
  function stats() {
    const dates = store.get('sessions')
    const today = new Date().toDateString()
    const week = new Date()
    week.setHours(0, 0, 0, 0)
    week.setDate(week.getDate() - 6)
    $('#stats').replaceChildren()
    for (const [label, value] of [
      ['Today', dates.filter((t) => new Date(t).toDateString() === today).length * 25 + ' min'],
      ['Last 7 days', dates.filter((t) => t >= week).length * 25 + ' min'],
      ['Total sessions', dates.length],
    ]) {
      const card = add($('#stats'), 'article', '')
      add(card, 'small', label.toUpperCase())
      add(card, 'div', '').appendChild(document.createElement('strong')).textContent = value
    }
  }
  function tick() {
    if (timer.end) {
      timer.left = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000))
      if (!timer.left) {
        if (timer.minutes === 25) {
          const dates = store.get('sessions')
          store.set('sessions', [...new Set([...dates, timer.end])])
          stats()
        }
        timer.end = 0
        persist()
      }
    }
    const digits = (n) => String(n).padStart(2, '0')
    const time = digits(Math.floor(timer.left / 60)) + ':' + digits(timer.left % 60)
    $('#time').textContent = time
    $('#focus').textContent = timer.end ? time : 'Focus'
    $('#toggle').textContent = timer.end
      ? 'Pause'
      : !timer.left
        ? 'Start again'
        : timer.left === timer.minutes * 60
          ? 'Start'
          : 'Resume'
    $('#elapsed').max = timer.minutes * 60
    $('#elapsed').value = timer.minutes * 60 - timer.left
    const message = timer.left
      ? ''
      : timer.minutes === 25
        ? 'Session complete! Time for a break.'
        : 'Break complete! Ready to focus?'
    if ($('#notice').textContent !== message) $('#notice').textContent = message
    document.querySelectorAll('[data-duration]').forEach((btn) => {
      btn.classList.toggle('selected', +btn.dataset.duration === timer.minutes)
      btn.disabled = !!timer.end
    })
  }
  function resetTimer(minutes) {
    timer = fresh(minutes)
    persist()
    tick()
  }
  document
    .querySelectorAll('[data-duration]')
    .forEach((btn) => (btn.onclick = () => resetTimer(+btn.dataset.duration)))
  $('#reset').onclick = () => resetTimer(timer.minutes)
  $('#toggle').onclick = () => {
    const running = timer.end
    tick()
    if (running) timer.end = 0
    else {
      if (!timer.left) timer = fresh(timer.minutes)
      timer.end = Date.now() + timer.left * 1000
    }
    persist()
    tick()
  }
  store.onChange((key) => {
    if (key === 'timer') timer = store.get('timer') || fresh(25)
    else if (key !== 'sessions') return
    stats()
    tick()
  })
  stats()
  tick()
  setInterval(tick, 1000)
  return stats
}
