import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server.mjs'
import { openProfiles } from '../profiles.mjs'

async function app(t, config) {
  const server = createApp(config)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  return (path, body, method = 'POST', headers = {}) =>
    fetch(
      url + path,
      body === undefined
        ? {}
        : {
            method,
            headers: { 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify(body),
          },
    )
}
const blank = { library: [], attempts: [], timer: null, sessions: [], theme: 'light', tasks: [] }
test('only public assets are served and foreign writes are rejected', async (t) => {
  const send = await app(t, { env: {} })
  assert.equal((await send('/web/styles.css')).status, 200)
  for (const path of ['/server.mjs', '/.grove/study.sqlite', '/.env', '/web/missing.js']) {
    assert.equal((await send(path)).status, 404)
  }
  assert.equal((await send('/study', {}, 'POST', { Origin: 'https://example.invalid' })).status, 403)
  assert.equal((await send('/study', { mode: 'quiz', topic: 'test', level: 'bad' })).status, 400)
  assert.equal((await send('/study', { mode: 'quiz', topic: 'test' })).status, 503)
  assert.equal((await send('/study', { topic: 'x'.repeat(33000) })).status, 413)
  assert.equal((await send('/profiles')).status, 503)
})
test('adaptation uses controlled guidance and malformed AI output never reaches the browser', async (t) => {
  const calls = []
  const send = await app(t, {
    env: { AI_PROVIDER: 'ollama' },
    request: async (url, opts) => {
      const body = JSON.parse(opts.body)
      calls.push(body)
      return Response.json({ response: body.format ? '{"quiz":[]}' : 'Lesson' })
    },
  })
  const input = { topic: 'Fractions', mode: 'tutor', level: 'guided', history: 'Never forward me' }
  const response = await send('/study', input)
  assert.deepEqual(await response.json(), { tutor: 'Lesson' })
  assert.match(calls[0].system, /fundamentals/)
  assert.doesNotMatch(JSON.stringify(calls), /Never forward me/)
  assert.equal((await send('/study', { ...input, level: 'challenge', mode: 'quiz' })).status, 502)
  assert.match(calls[1].system, /multi-step|reasoning step/)
  assert.equal(
    (await send('/study', { ...input, connection: { type: 'api', key: 'foo', url: {}, model: 'bar' } }))
      .status,
    503,
  )
})
test('SQLite profiles survive restart, remain isolated, and reject overwrites and invalid backups', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'grove-db-'))
  const filename = join(dir, 'test.sqlite')
  let profiles = await openProfiles(filename)
  t.after(async () => {
    profiles?.close()
    await rm(dir, { recursive: true, force: true })
  })
  if (!profiles) return t.skip('SQLite requires a recent Node.js version')
  const a = profiles.create('First', { ...blank, key: 'not stored' })
  const b = profiles.create('Second', blank)
  profiles.close()
  profiles = await openProfiles(filename)
  const send = await app(t, { profiles, env: {} })
  const path = '/profiles/' + a.id
  const change = {
    revision: 0,
    key: 'tasks',
    value: [{ name: 'Read', date: '2027-01-02', id: 'one', done: false }],
  }
  assert.equal((await send('/profiles', { name: 'bad', data: {} })).status, 400)
  assert.equal((await send('/profiles', { name: 'First', data: blank })).status, 400)
  assert.equal((await send(path, { ...change, value: [false] }, 'PUT')).status, 400)
  assert.equal((await send(path, change, 'PUT')).status, 200)
  assert.equal((await send(path, { ...change, value: [] }, 'PUT')).status, 409)
  const result = await (await send(path)).json()
  assert.equal(result.data.tasks[0].name, 'Read')
  assert.equal(result.data.key, undefined)
  assert.deepEqual(profiles.get(b.id).data, blank)
  assert.equal((await (await send('/profiles')).json()).length, 2)
})
