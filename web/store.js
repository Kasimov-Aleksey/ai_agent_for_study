function browserStore(warn) {
  const listeners = []
  const memory = new Map()
  function readFlag(name) {
    if (memory.has(name)) return memory.get(name)
    try {
      return localStorage.getItem(name)
    } catch {
      warn('Browser storage is unavailable. Changes will only last until you close this page.')
      return null
    }
  }
  function writeFlag(name, value) {
    try {
      localStorage.setItem(name, value)
      memory.delete(name)
      return true
    } catch {
      memory.set(name, value)
      warn('Browser storage is unavailable or full. Export a backup before leaving this page.')
      return false
    }
  }
  function get(key) {
    const raw = readFlag(storageKeys[key])
    const fallback = key === 'theme' ? 'light' : key === 'timer' ? null : []
    if (raw === null) return fallback
    const invalid = () =>
      warn('Some saved ' + key + ' could not be read. Other study data is still available.')
    try {
      return readRecords(key, key === 'theme' ? raw : JSON.parse(raw), invalid)
    } catch {
      invalid()
      return fallback
    }
  }
  window.addEventListener('storage', (event) => {
    for (const [key, name] of Object.entries(storageKeys)) {
      if (event.key === name || event.key === null) for (const fn of listeners) fn(key)
    }
  })
  return {
    get,
    readFlag,
    writeFlag,
    onChange: (fn) => listeners.push(fn),
    set(key, value) {
      writeFlag(storageKeys[key], key === 'theme' ? value : JSON.stringify(value))
      return true
    },
  }
}

function snapshot(store) {
  return readSnapshot(Object.fromEntries(Object.keys(storageKeys).map((key) => [key, store.get(key)])))
}
