// Run separately with npm run test:ui. All data and model responses are local fixtures.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createApp } from '../server.mjs'
import { openProfiles } from '../profiles.mjs'

const profiles = await openProfiles(':memory:')
const requests = []
const quiz = Array.from({ length: 5 }, (_, i) => ({
  question: 'What is ' + i + ' + 1?',
  options: [String(i), String(i + 1), '20'],
  answer: 1,
  explanation: 'Adding one gives the next whole number.',
}))
const server = createApp({
  profiles,
  env: { AI_PROVIDER: 'ollama' },
  request: async (url, opts) => {
    requests.push(JSON.parse(opts.body))
    return Response.json({ response: JSON.stringify({ quiz }) })
  },
})
const browser = await chromium.launch()
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port
const errors = []
const page = await browser.newPage({ viewport: { width: 1180, height: 900 } })
page.on('pageerror', (e) => errors.push(e.message))
page.setDefaultTimeout(5000)
const el = (selector) => page.locator(selector)
const button = (name) => page.getByRole('button', { name, exact: true })
const answer = async (i, name) =>
  el('#out .answers').nth(i).getByRole('button', { name, exact: true }).click()
const ready = () => el('#topics button').first().waitFor()
const noOverflow = async () =>
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
const capture = async (name) => {
  if (process.env.GROVE_SCREENSHOTS)
    await page.screenshot({ path: process.env.GROVE_SCREENSHOTS + name + '.png', fullPage: true })
}
async function reloadAfter(action) {
  await Promise.all([page.waitForEvent('load'), action()])
  await ready()
}
try {
  await page.goto(url)
  await ready()
  await page.evaluate(() => {
    localStorage.grove = '{'
    localStorage.groveTasks = '[null,{"date":false}]'
    localStorage['grove.timer'] = 'not-json'
    localStorage.groveSessions = '[false,{}]'
    localStorage['grove.attempts'] = '{}'
  })
  await page.reload()
  await ready()
  assert.ok(await el('#storageWarning').isVisible())
  assert.equal(await el('#topics button').count(), 6)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await ready()
  await button('Quiz').click()
  await el('#topics button').first().click()
  await answer(0, 'Hydrogen')
  assert.match(await el('.explanation').innerText(), /water/)
  await answer(1, 'Starch')
  await answer(2, 'Carbon dioxide')
  await button('Retry missed (2)').click()
  await answer(0, 'Oxygen')
  await answer(1, 'Chlorophyll')
  await button('View progress').click()
  assert.equal(await el('#progressPanel details').count(), 2)
  assert.match(await el('#progressPanel').innerText(), /33%/)
  await capture('progress')
  await el('#progressPanel summary').last().click()
  await button('Prepare tutor question').first().click()
  assert.match(await el('textarea').inputValue(), /I chose Hydrogen/)
  assert.equal(requests.length, 0)
  await button('Progress').click()
  await button('Practise').click()
  assert.ok(await el('#out details').isVisible())
  assert.equal(requests.length, 0)
  await page.reload()
  await ready()
  await button('Progress').click()
  await button('Add to planner').click()
  assert.match(await el('#tasks').innerText(), /Review Photosynthesis/)
  await button('Progress').click()
  await button('In planner').click()
  assert.equal(await el('#tasks article').count(), 1)
  console.log('PASS startup recovery, explanations, retries, adaptive practice and history')

  await el('#taskName').fill('Overdue draft')
  await el('#due').fill('2020-01-02')
  await el('#remind').fill('2020-01-01T09:00')
  await button('Add task').click()
  await button('Dismiss').click()
  await el('#filters').getByText('Overdue').click()
  await button('Edit').click()
  await el('#taskName').fill('Revised')
  await button('Save changes').click()
  await el('#tasks article').filter({ hasText: 'Revised' }).getByRole('checkbox').click()
  await button('Completed').click()
  assert.equal(await el('#tasks article').count(), 1)
  await el('#tasks input').click()
  assert.equal(await el('#tasks article').count(), 0)
  await button('Overdue').click()
  page.once('dialog', (d) => d.accept())
  await button('Delete').click()
  await button('All').click()
  assert.equal(await el('#tasks article').count(), 1)
  await button('Next month').click()
  await el('#days button').first().click()
  assert.match(await el('#due').inputValue(), /-01$/)
  await el('#focus').click()
  await el('#toggle').click()
  await page.reload()
  await ready()
  await el('#focus').click()
  assert.equal(await el('#toggle').innerText(), 'Pause')
  await el('#reset').click()
  console.log('PASS planner CRUD, date and status filters, reminder dismissal and timer reload')

  await el('#openSettings').click()
  await el('#theme').selectOption('dark')
  await el('#adapt').check()
  await button('Save settings').click()
  await page.setViewportSize({ width: 360, height: 820 })
  await button('Progress').click()
  await noOverflow()
  await capture('mobile')
  await button('Study').click()
  await button('Quiz').click()
  await el('textarea').fill('Adding one')
  await button('Start →').click()
  for (let i = 0; i < 5; i++) await answer(i, String(i))
  assert.equal(await el('#out .explanation').count(), 5)
  await button('Start →').click()
  await el('#out .answers').first().waitFor()
  assert.match(requests[1].system, /fundamentals/)
  assert.equal(requests[1].prompt, 'Adding one')
  await button('My library').click()
  await el('#saved article button').first().click()
  assert.equal(await el('#out .answers').count(), 5)
  assert.equal(requests.length, 2)
  await noOverflow()
  console.log('PASS mobile, dark mode, AI response validation, adapted prompts and saved quiz playback')

  await el('#openSettings').click()
  await el('#source').selectOption('api')
  await el('#model').fill('test')
  await el('#endpoint').fill('https://example.invalid/v1/chat/completions')
  await el('#secret').fill('fixture-key-not-for-export')
  await button('Save settings').click()
  await el('#openSettings').click()
  const [download] = await Promise.all([page.waitForEvent('download'), button('Export backup').click()])
  const file = await download.path()
  const text = await readFile(file, 'utf8')
  assert.ok(!text.includes('fixture-key-not-for-export'))
  assert.equal(JSON.parse(text).data.attempts.length, 3)
  if (profiles) {
    await el('#manageProfiles').click()
    await el('#profileName').fill('Test restore')
    await el('#profileSource').selectOption('backup')
    await el('#backupFile').setInputFiles({
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    })
    await button('Create and open').click()
    await el('#profileError').waitFor()
    assert.equal(profiles.list().length, 0)
    await el('#backupFile').setInputFiles(file)
    await reloadAfter(() => button('Create and open').click())
    await button('Progress').click()
    assert.equal(await el('#progressPanel details').count(), 3)
    await button('Planner').click()
    assert.equal(await el('#tasks article').count(), 1)
    await el('#taskName').fill('SQLite task')
    const saved = page.waitForResponse((res) => res.request().method() === 'PUT')
    await button('Add task').click()
    assert.ok((await saved).ok())
    await page.reload()
    await ready()
    await button('Planner').click()
    assert.equal(await el('#tasks article').count(), 2)
    await el('#openSettings').click()
    await el('#manageProfiles').click()
    await el('#profileList').selectOption('')
    await reloadAfter(() => button('Open').click())
    await button('Planner').click()
    assert.equal(await el('#tasks article').count(), 1)
    console.log('PASS safe export, invalid backup rejection, SQLite restore, writes and profile isolation')
  }
  await page.goto(new URL('../index.html', import.meta.url).href)
  await ready()
  await button('Quiz').click()
  await el('#topics button').last().click()
  assert.equal(await el('#out .answers').count(), 3)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled')
      },
    })
  })
  await page.reload()
  await ready()
  await button('Planner').click()
  await el('#taskName').fill('In memory')
  await button('Add task').click()
  assert.match(await el('#tasks').innerText(), /In memory/)
  assert.ok(await el('#storageWarning').isVisible())
  assert.deepEqual(errors, [])
  console.log('PASS offline file launch, blocked storage, no uncaught errors')
} finally {
  await browser.close()
  server.close()
  profiles?.close()
}
