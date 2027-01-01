async function profileRequest(path = '', method = 'GET', data) {
  const response = await fetch('/profiles' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    cache: 'no-store',
  })
  if (!response.ok) throw Object.assign(Error('Profile request failed'), { status: response.status })
  return response.json()
}

// A write queue preserves the order of timer, task and quiz updates. A stale
// revision stops the queue instead of overwriting another tab's newer work.
function profileStore(browser, profile, warn) {
  const { id, name, data } = profile
  let revision = profile.revision,
    pending = 0,
    failed = false,
    queue = Promise.resolve()
  const status = $('#profileStatus')
  const label = 'Local SQLite profile · ' + name
  status.textContent = label
  window.addEventListener('beforeunload', (event) => {
    if (pending || failed) {
      event.preventDefault()
      event.returnValue = true
    }
  })
  return {
    ...browser,
    onChange() {}, // The server revision guards this tab's snapshot.
    readFlag: (key) => browser.readFlag(id + '.' + key),
    writeFlag: (key, value) => browser.writeFlag(id + '.' + key, value),
    get: (key) => structuredClone(data[key]),
    set(key, value) {
      const copy = structuredClone(value)
      data[key] = copy
      pending++
      status.textContent = label + ' · Saving…'
      queue = queue
        .then(async () => {
          if (failed) return
          const result = await profileRequest('/' + id, 'PUT', { key, value: copy, revision })
          revision = result.revision
        })
        .catch((error) => {
          failed = true
          status.textContent = label + ' · Unsaved changes'
          const reason = error.status === 409 ? 'Another tab updated this profile.' : 'Profile save failed.'
          warn(reason + ' Export a backup of this tab, then reload before continuing.')
        })
        .finally(() => {
          pending--
          if (!pending && !failed) status.textContent = label
        })
      return true
    },
    async flush() {
      await queue
      if (failed) throw Error('Unsaved changes')
    },
  }
}

async function initProfiles(browser, warn) {
  let store = browser,
    active = '',
    available = false
  if (location.protocol !== 'file:') {
    try {
      const profiles = await profileRequest()
      available = true
      const id = browser.readFlag('grove.currentProfile')
      if (id) {
        if (!profiles.some((p) => p.id === id)) throw Error('Missing profile')
        const profile = await profileRequest('/' + id)
        store = profileStore(browser, profile, warn)
        active = id
      }
    } catch {
      if (browser.readFlag('grove.currentProfile'))
        warn('Could not load your profile. This tab is using separate browser data.')
    }
  }
  const dialog = $('#profiles'),
    list = $('#profileList'),
    error = $('#profileError')
  $('#exportData').onclick = () => {
    const json = JSON.stringify({ format: 'grove-1', data: snapshot(store) })
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'grove-' + localDay() + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  $('#manageProfiles').onclick = async () => {
    error.textContent = ''
    list.disabled = $('#switchProfile').disabled = $('#newProfile .primary').disabled = true
    list.replaceChildren(new Option('Browser only', ''))
    dialog.showModal()
    try {
      if (!available) throw Error()
      for (const p of await profileRequest()) list.add(new Option(p.name, p.id))
      list.value = active
      list.disabled = $('#switchProfile').disabled = $('#newProfile .primary').disabled = false
    } catch {
      error.textContent = 'Run node server.mjs with Node 24 to create profiles or restore a backup.'
      list.disabled = $('#switchProfile').disabled = !active
    }
  }
  $('#closeProfiles').onclick = () => dialog.close()
  async function open(id) {
    try {
      await store.flush?.()
      if (!browser.writeFlag('grove.currentProfile', id)) throw Error()
      location.reload()
    } catch {
      error.textContent = 'Unable to switch. Export any unsaved changes first.'
    }
  }
  $('#switchProfile').onclick = () => open(list.value)
  const source = $('#profileSource'),
    file = $('#backupFile')
  source.onchange = () => {
    $('#backupLabel').hidden = source.value !== 'backup'
    file.required = source.value === 'backup'
  }
  $('#newProfile').onsubmit = async (event) => {
    event.preventDefault()
    const button = $('#newProfile .primary')
    button.disabled = true
    error.textContent = ''
    try {
      const name = $('#profileName').value.trim()
      if (!name) throw Error()
      let data = { library: [], sessions: [], tasks: [], attempts: [], timer: null, theme: 'light' }
      if (source.value === 'copy') data = snapshot(store)
      if (source.value === 'backup') {
        if (!file.files.length || file.files[0].size > 8 * 1024 * 1024) throw Error()
        const backup = JSON.parse(await file.files[0].text())
        if (backup?.format !== 'grove-1') throw Error()
        data = readSnapshot(backup.data)
      }
      const result = await profileRequest('', 'POST', { name, data })
      await open(result.id)
    } catch {
      error.textContent = 'Use a unique name and a valid Grove backup up to 8 MB.'
    } finally {
      button.disabled = false
    }
  }
  return store
}
