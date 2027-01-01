import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { storageKeys, readSnapshot, readRecords } from './web/records.js'

export async function openProfiles(filename) {
  // Node 20 still supports browser-only study.
  let DatabaseSync
  try {
    ;({ DatabaseSync } = await import('node:sqlite'))
  } catch (error) {
    if (error.code === 'ERR_UNKNOWN_BUILTIN_MODULE') return null
    throw error
  }
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS profiles(
      id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, revision INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS records(
      profile TEXT REFERENCES profiles(id) ON DELETE CASCADE, category TEXT, position INTEGER, value TEXT NOT NULL,
      PRIMARY KEY(profile,category,position)
    );
  `)
  const addRow = db.prepare('INSERT INTO records VALUES (?,?,?,?)')
  function replace(id, key, value) {
    db.prepare('DELETE FROM records WHERE profile=? AND category=?').run(id, key)
    const rows = Array.isArray(value) ? value : [value]
    rows.forEach((row, index) => addRow.run(id, key, index, JSON.stringify(row)))
  }
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return {
    list: () => db.prepare('SELECT id,name FROM profiles ORDER BY name').all(),
    create(name, data) {
      const clean = readSnapshot(data)
      const id = randomUUID()
      return transaction(() => {
        db.prepare('INSERT INTO profiles(id,name) VALUES (?,?)').run(id, name)
        for (const [key, value] of Object.entries(clean)) replace(id, key, value)
        return { id, name }
      })
    },
    get(id) {
      const profile = db.prepare('SELECT * FROM profiles WHERE id=?').get(id)
      if (!profile) return null
      const data = { attempts: [], library: [], sessions: [], tasks: [] }
      for (const row of db
        .prepare('SELECT * FROM records WHERE profile=? ORDER BY category,position')
        .all(id)) {
        const value = JSON.parse(row.value)
        if (Array.isArray(data[row.category])) data[row.category].push(value)
        else data[row.category] = value
      }
      return { ...profile, data: readSnapshot(data) }
    },
    save(id, { key, value, revision }) {
      if (!Object.hasOwn(storageKeys, key) || typeof key !== 'string' || !Number.isSafeInteger(revision))
        throw Error('Invalid update')
      const clean = readRecords(key, value, () => {
        throw Error('Invalid record')
      })
      return transaction(() => {
        const update = db
          .prepare('UPDATE profiles SET revision=revision+1 WHERE id=? AND revision=?')
          .run(id, revision)
        if (!update.changes) return null
        replace(id, key, clean)
        return { revision: revision + 1 }
      })
    },
    close: () => db.close(),
  }
}
