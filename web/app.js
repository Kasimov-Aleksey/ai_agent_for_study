const $ = (selector) => document.querySelector(selector)
function add(parent, tag, label, click) {
  const node = document.createElement(tag)
  node.textContent = label
  if (click) node.onclick = click
  parent.append(node)
  return node
}
function warn(message) {
  const banner = $('#storageWarning')
  banner.hidden = false
  banner.textContent = message
}

async function startGrove() {
  const store = await initProfiles(browserStore(warn), warn)
  document.documentElement.dataset.theme = store.get('theme')
  const getConnection = initSettings(store)
  const stats = initFocus(store)
  const planner = initPlanner(store)
  const progress = initProgress(store, navigate, planner.schedule)
  const study = initStudy(store, navigate, getConnection, progress.record)
  const panels = {
    home: 'desk',
    planner: 'plannerPanel',
    focus: 'focusPanel',
    progress: 'progressPanel',
    library: 'saved',
  }
  function navigate(destination) {
    for (const [id, panel] of Object.entries(panels)) {
      $('#' + panel).hidden = id !== destination
      $('#' + id).classList.toggle('selected', id === destination)
    }
    if (destination === 'focus') stats()
    if (destination === 'planner') planner.renderTasks()
    if (destination === 'library') study.library()
    if (destination === 'progress') progress.render(study)
    window.scrollTo(0, 0)
  }
  for (const id of Object.keys(panels)) $('#' + id).onclick = () => navigate(id)
  store.onChange((key) => {
    if (key === 'theme') document.documentElement.dataset.theme = store.get(key)
    if (key === 'attempts') progress.suggestion()
    if (!$('#progressPanel').hidden && ['tasks', 'attempts'].includes(key)) progress.render(study)
  })
}

startGrove().catch(() => warn('Grove could not start. Reload the page or check your local server.'))
