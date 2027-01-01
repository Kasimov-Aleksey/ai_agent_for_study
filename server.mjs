import { generate, provider } from './ai.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readLesson } from './web/quiz.js'
import { openProfiles } from './profiles.mjs'

const formats = {
  tutor: 'Give a clear explanation with an example and a practice question. Use plain text.',
  cards:
    'Return JSON with a cards array of five distinct flashcards. Each has a full question in front and a concise factual answer in back, both strings.',
  quiz: 'Return JSON {"quiz":[{"question":"...","options":["...","...","..."],"answer":0,"explanation":"..."}]} with five distinct questions. Use unique, independent options in any order. Give the zero-based correct index. Include a short explanation of why it is correct and why common distractors are wrong.',
}
const guidance = {
  standard: 'Use an intermediate level.',
  guided: 'Teach the fundamentals in small steps with a worked example. Avoid multi-step test questions.',
  challenge: 'Use challenging applied problems that require more than one reasoning step.',
}
const assets = new Set(
  [
    'app',
    'focus',
    'learning',
    'lessons',
    'planner',
    'profiles',
    'progress',
    'quiz',
    'records',
    'settings',
    'store',
    'study',
  ].map((name) => '/web/' + name + '.js'),
)
assets.add('/web/styles.css')
assets.add('/')

async function readJSON(req, limit) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(Error('Too large'), { status: 413 })
    chunks.push(chunk)
  }
  const data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid JSON')
  return data
}

export function createApp({ profiles = null, env = process.env, request = fetch } = {}) {
  return createServer(async (req, res) => {
    const send = (status, data) =>
      res
        .writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
        .end(JSON.stringify(data))
    const host = req.headers.host
    const port = req.socket.localPort
    if (
      !['127.0.0.1:' + port, 'localhost:' + port].includes(host) ||
      (req.headers.origin && req.headers.origin !== 'http://' + host) ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
      return send(403)
    const path = req.url
    const json = req.headers['content-type']?.split(';')[0] === 'application/json'
    if (req.method === 'GET' && assets.has(path)) {
      try {
        const mime = path === '/' ? 'text/html' : path.endsWith('.css') ? 'text/css' : 'text/javascript'
        const file = path === '/' ? './index.html' : '.' + path
        const bytes = await readFile(new URL(file, import.meta.url))
        return res.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' }).end(bytes)
      } catch {
        return send(404)
      }
    }
    if (req.method === 'GET' && path === '/provider')
      return res.writeHead(200, { 'Cache-Control': 'no-store' }).end(provider(env))
    const route = path.match(/^\/profiles(?:\/([a-f0-9-]{36}))?$/)
    if (route) {
      if (!profiles) return send(503)
      const id = route[1]
      try {
        if (req.method === 'GET') {
          const result = id ? profiles.get(id) : profiles.list()
          return send(result ? 200 : 404, result)
        }
        if (!json) return send(415)
        const input = await readJSON(req, 8 * 1024 * 1024)
        if (req.method === 'POST' && !id) {
          if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 60) return send(400)
          return send(201, profiles.create(input.name.trim(), input.data))
        }
        if (req.method === 'PUT' && id) {
          const result = profiles.save(id, input)
          return send(result ? 200 : 409, result)
        }
        return send(405)
      } catch (error) {
        return send(error.status || 400)
      }
    }
    if (path !== '/study' || req.method !== 'POST' || !json) return send(404)
    let input
    try {
      input = await readJSON(req, 32000)
    } catch (error) {
      return send(error.status || 400)
    }
    const { mode, topic, level = 'standard', connection } = input
    if (
      typeof mode !== 'string' ||
      !Object.hasOwn(formats, mode) ||
      typeof level !== 'string' ||
      !Object.hasOwn(guidance, level) ||
      typeof topic !== 'string' ||
      !topic.trim() ||
      topic.length > 6000
    )
      return send(400)
    const config =
      connection == null
        ? env
        : {
            AI_PROVIDER: connection.type,
            MODEL: connection.model,
            API_KEY: connection.key,
            API_URL: connection.url,
          }
    if (provider(config) === 'off') return send(503)
    try {
      const prompt = ['You are an English-speaking study tutor.', guidance[level], formats[mode]].join(' ')
      const raw = await generate(prompt, topic, mode !== 'tutor', config, request)
      const result = readLesson(mode, raw, true)
      return result ? send(200, result) : send(502)
    } catch {
      return send(502)
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const filename = process.env.GROVE_DB || fileURLToPath(new URL('./.grove/study.sqlite', import.meta.url))
  const profiles = await openProfiles(filename)
  createApp({ profiles }).listen(3752, '127.0.0.1', () => console.log('http://127.0.0.1:3752'))
}
