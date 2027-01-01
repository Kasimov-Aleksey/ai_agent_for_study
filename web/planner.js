function taskStatus(task, today) {
  if (task.done) return 'Completed'
  if (task.date < today) return 'Overdue'
  return task.date === today ? 'Today' : 'Upcoming'
}

function initPlanner(store) {
  let tasks = store.get('tasks'),
    editing = null,
    filter = 'All'
  const taskName = $('#taskName'),
    due = $('#due')
  function clearTask() {
    editing = null
    $('#taskForm').reset()
    due.value = localDay()
    $('#saveTask').textContent = 'Add task'
    $('#cancelTask').hidden = true
  }
  function saveTasks(next) {
    if (!store.set('tasks', next)) return false
    tasks = next
    renderTasks()
    return true
  }
  function renderTasks() {
    drawCalendar()
    reminders()
    const today = localDay()
    const status = (t) => taskStatus(t, today)
    const list = $('#tasks')
    list.replaceChildren()
    $('#summary').textContent =
      tasks.filter((t) => !t.done).length +
      ' open · ' +
      tasks.filter((t) => status(t) === 'Overdue').length +
      ' overdue'
    if (selectedDay) $('#summary').textContent = 'Tasks · ' + selectedDay
    const visible = tasks.filter((t) =>
      selectedDay ? t.date === selectedDay : filter === 'All' || status(t) === filter,
    )
    visible.sort((a, b) => a.done - b.done || a.date.localeCompare(b.date))
    if (!visible.length)
      add(list, 'p', tasks.length ? 'No tasks in this view.' : 'Add your first task above.')
    for (const t of visible) {
      const row = add(list, 'article', '')
      row.className = 'row'
      const label = add(row, 'label', '')
      const check = add(label, 'input', '')
      check.type = 'checkbox'
      check.checked = t.done
      check.onchange = () => {
        if (!saveTasks(tasks.map((x) => (x === t ? { ...x, done: check.checked } : x))))
          check.checked = t.done
      }
      add(label, t.done ? 's' : 'b', t.name)
      const date = new Date(t.date + 'T12:00:00').toLocaleDateString('en-GB', { dateStyle: 'medium' })
      const stamp = add(
        label,
        'div',
        status(t) + ' · ' + date + (t.remind ? ' · Reminder ' + t.remind.replace('T', ' ') : ''),
      )
      if (status(t) === 'Overdue') stamp.className = 'late'
      add(row, 'button', 'Edit', () => {
        editing = t.id
        taskName.value = t.name
        due.value = t.date
        $('#remind').value = t.remind || ''
        $('#saveTask').textContent = 'Save changes'
        $('#cancelTask').hidden = false
        taskName.focus()
      })
      add(row, 'button', 'Delete', () => {
        if (
          confirm('Delete “' + t.name + '”?') &&
          saveTasks(tasks.filter((x) => x !== t)) &&
          editing === t.id
        )
          clearTask()
      })
    }
  }
  $('#taskForm').onsubmit = (e) => {
    e.preventDefault()
    const name = taskName.value.trim()
    if (!name) return taskName.focus()
    const data = { name, date: due.value, remind: $('#remind').value }
    if (!validDay(data.date) || (data.remind && !validDay(data.remind.slice(0, 10)))) {
      alert('Use a valid date with a four-digit year.')
      return
    }
    const next = editing
      ? tasks.map((t) => (t.id === editing ? { ...t, ...data } : t))
      : [...tasks, { ...data, id: crypto.randomUUID(), done: false }]
    if (saveTasks(next)) {
      clearTask()
      $('#filters button').click()
    }
  }
  $('#cancelTask').onclick = clearTask
  for (const button of document.querySelectorAll('#filters button')) {
    button.onclick = () => {
      selectedDay = ''
      $('#filters .selected')?.classList.remove('selected')
      button.classList.add('selected')
      filter = button.textContent
      renderTasks()
    }
  }
  clearTask()
  let lastDay = localDay()
  setInterval(() => {
    if (lastDay !== localDay()) {
      lastDay = localDay()
      renderTasks()
    }
  }, 30000)
  store.onChange((key) => {
    if (key === 'tasks') {
      tasks = store.get('tasks')
      if (editing && !tasks.some((t) => t.id === editing)) clearTask()
      renderTasks()
    }
  })
  let month = new Date(),
    selectedDay = ''
  month.setDate(1)
  function drawCalendar() {
    const year = month.getFullYear(),
      m = month.getMonth()
    $('#month').textContent = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    const grid = $('#days')
    grid.replaceChildren()
    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) add(grid, 'b', day)
    for (let i = 0; i < (month.getDay() + 6) % 7; i++) add(grid, 'span', '')
    for (let n = 1; n <= new Date(year, m + 1, 0).getDate(); n++) {
      const date = [year, String(m + 1).padStart(2, '0'), String(n).padStart(2, '0')].join('-')
      const entries = tasks.filter((t) => t.date === date)
      const btn = add(grid, 'button', n, () => {
        selectedDay = date
        if (!editing) due.value = date
        $('#filters .selected')?.classList.remove('selected')
        renderTasks()
        $('#summary').scrollIntoView({ block: 'nearest' })
      })
      btn.title = entries.map((t) => t.name).join('\n') || date
      btn.setAttribute('aria-pressed', String(selectedDay === date))
      if (date === localDay()) btn.classList.add('today')
      if (entries.length) {
        const count = entries.filter((t) => !t.done).length
        const tag = add(btn, 'span', count || '✓')
        if (count && date < localDay()) tag.style.background = '#a1412a'
      }
    }
  }
  function changeMonth(offset) {
    if (offset) month.setMonth(month.getMonth() + offset)
    else {
      month = new Date()
      month.setDate(1)
    }
    $('#filters button').click()
  }
  $('#prev').onclick = () => changeMonth(-1)
  $('#next').onclick = () => changeMonth(1)
  $('#current').onclick = () => changeMonth(0)

  const alerts = $('#alerts')
  function reminders() {
    alerts.replaceChildren()
    for (const t of tasks) {
      if (t.done || !t.remind || new Date(t.remind).getTime() > Date.now()) continue
      const key = 'grove.alert.' + t.id
      const state = store.readFlag(key)
      if (state === 'dismissed' + t.remind) continue
      const row = add(alerts, 'article', '')
      row.className = 'row'
      add(row, 'b', 'Reminder · ' + t.name + ' · Due ' + t.date)
      add(row, 'button', 'Dismiss', () => {
        store.writeFlag(key, 'dismissed' + t.remind)
        reminders()
      })
      if (
        state !== t.remind &&
        store.readFlag('groveNotify') === 'yes' &&
        window.Notification?.permission === 'granted'
      ) {
        try {
          new Notification('Grove study reminder', { body: t.name + ' · Due ' + t.date, tag: key })
          store.writeFlag(key, t.remind)
        } catch {
          $('#notify').textContent = 'Browser alerts unavailable'
        }
      }
    }
  }
  const notify = $('#notify')
  function notifyLabel() {
    notify.textContent =
      store.readFlag('groveNotify') === 'yes' ? 'Turn off browser alerts' : 'Enable browser alerts'
  }
  notify.onclick = async () => {
    if (store.readFlag('groveNotify') === 'yes') store.writeFlag('groveNotify', 'no')
    else {
      if (!window.Notification || (await Notification.requestPermission()) !== 'granted') {
        notify.textContent = 'Browser alerts unavailable · In-app only'
        return
      }
      store.writeFlag('groveNotify', 'yes')
    }
    notifyLabel()
    reminders()
  }
  notifyLabel()
  reminders()
  setInterval(reminders, 15000)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) reminders()
  })
  function schedule(name, date) {
    if (!tasks.some((t) => !t.done && t.date === date && t.name === name)) {
      if (!saveTasks([...tasks, { id: crypto.randomUUID(), name, date, done: false, remind: '' }]))
        return false
    }
    month = new Date(date + 'T12:00')
    month.setDate(1)
    $('#filters button').click()
    return true
  }
  return { renderTasks, schedule }
}

if (typeof module !== 'undefined') module.exports = { taskStatus }
