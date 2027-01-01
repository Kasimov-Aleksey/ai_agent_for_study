function initSettings(store) {
  let connection = null,
    serverChoice = 'off'
  const settings = $('#settings'),
    source = $('#source'),
    model = $('#model'),
    endpoint = $('#endpoint'),
    secret = $('#secret')
  function displayChoice() {
    const choice = connection?.type || serverChoice
    $('#provider').textContent = {
      api: 'AI · EXTERNAL API',
      ollama: 'AI · LOCAL OLLAMA',
      off: 'AI OFF · BUILT-IN TOPICS AVAILABLE',
    }[choice]
  }
  if (location.protocol !== 'file:')
    fetch('/provider')
      .then((r) => r.text())
      .then((value) => {
        if (['api', 'ollama'].includes(value)) {
          serverChoice = value
          source.lastElementChild.hidden = false
          source.lastElementChild.textContent = 'Server configuration · ' + value
          displayChoice()
        }
      })
      .catch(() => {})
  function fields() {
    const api = source.value === 'api',
      local = source.value === 'ollama'
    for (const field of [model, endpoint, secret]) {
      field.disabled = field.parentElement.hidden = !(api || (field === model && local))
      field.setCustomValidity('')
    }
    model.placeholder = local ? 'e.g. qwen2.5:3b' : 'Enter the provider’s model ID'
    $('#hint').textContent = api
      ? 'Use a trusted endpoint. It receives your API key and study prompts when you start a session.'
      : local
        ? 'Use an installed model on localhost:11434.'
        : source.value === 'off'
          ? 'Built-in study topics remain available.'
          : 'Use the provider configured on the server.'
  }
  $('#openSettings').onclick = () => {
    source.value = connection?.type || (serverChoice === 'off' ? 'off' : 'server')
    model.value = connection?.model || ''
    endpoint.value = connection?.url || ''
    secret.value = connection?.key || ''
    fields()
    $('#theme').value = document.documentElement.dataset.theme
    $('#adapt').checked = store.readFlag('groveAdapt') === 'yes'
    settings.showModal()
    settings.scrollTop = 0
  }
  source.onchange = () => {
    model.value = secret.value = endpoint.value = ''
    fields()
  }
  endpoint.oninput = () => {
    secret.value = ''
    endpoint.setCustomValidity('')
  }
  for (const field of [model, secret]) field.oninput = () => field.setCustomValidity('')
  $('#cancelSettings').onclick = () => settings.close()
  settings.onclose = () => {
    secret.value = ''
  }
  $('#preferences').onsubmit = (e) => {
    e.preventDefault()
    const type = source.value
    for (const field of [model, secret]) {
      if (!field.disabled && !field.value.trim()) {
        field.setCustomValidity('Enter a value.')
        return field.reportValidity()
      }
    }
    if (type === 'api') {
      const url = new URL(endpoint.value)
      if (url.protocol !== 'https:' || url.username || url.password) {
        endpoint.setCustomValidity('Use HTTPS without embedded credentials.')
        return endpoint.reportValidity()
      }
    }
    connection = type === 'server' ? null : { type }
    if (type === 'api' || type === 'ollama') connection.model = model.value.trim()
    if (type === 'api') Object.assign(connection, { url: endpoint.value, key: secret.value.trim() })
    document.documentElement.dataset.theme = $('#theme').value
    store.set('theme', $('#theme').value)
    store.writeFlag('groveAdapt', $('#adapt').checked ? 'yes' : 'no')
    displayChoice()
    settings.close()
  }
  return () => connection
}
