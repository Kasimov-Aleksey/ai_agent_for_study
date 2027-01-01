export function provider(env) {
  const present = (value) => typeof value === 'string' && value.trim().length > 0
  if (env.AI_PROVIDER === 'ollama' && (!env.MODEL || present(env.MODEL))) return 'ollama'
  if (env.AI_PROVIDER === 'api' && present(env.API_KEY) && present(env.MODEL) && present(env.API_URL)) {
    try {
      const url = new URL(env.API_URL)
      if (url.protocol === 'https:' && !url.username && !url.password) return 'api'
    } catch {
      return 'off'
    }
  }
  return 'off'
}

export async function generate(system, topic, json, env = process.env, request = fetch) {
  const choice = provider(env)
  if (choice === 'off') throw Error('AI disabled')
  const api = choice === 'api'
  const headers = { 'Content-Type': 'application/json' }
  if (api) headers.Authorization = 'Bearer ' + env.API_KEY
  const body = api
    ? {
        model: env.MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: topic },
        ],
        response_format: json ? { type: 'json_object' } : undefined,
      }
    : {
        model: env.MODEL || 'qwen2.5:3b',
        stream: false,
        system,
        prompt: topic,
        format: json ? 'json' : undefined,
      }
  const result = await request(api ? env.API_URL : 'http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(120000),
  })
  if (!result.ok) throw Error('Generation failed')
  const data = await result.json()
  const text = api ? data.choices[0].message.content : data.response
  if (typeof text !== 'string' || !text.trim() || text.length > 100000) throw Error('Invalid model response')
  return json ? JSON.parse(text) : { tutor: text }
}
