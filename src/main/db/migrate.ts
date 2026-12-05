import type { Database as DB } from 'better-sqlite3-multiple-ciphers'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import { logger } from '../util/logger'

interface Migration {
  name: string
  sql: string
}

function loadMigrations(): Migration[] {
  // When packaged, SQL files are in out/main/db/migrations
  const dir = join(app.getAppPath(), 'out', 'main', 'db', 'migrations')
  const alt = join(app.getAppPath(), 'src', 'main', 'db', 'migrations')
  const candidates = [dir, alt]
  for (const d of candidates) {
    try {
      const files = readdirSync(d).filter((f) => f.endsWith('.sql')).sort()
      return files.map((f) => ({ name: f, sql: readFileSync(join(d, f), 'utf8') }))
    } catch {
      continue
    }
  }
  throw new Error('Migrations directory not found')
}

export function runMigrations(db: DB): void {
  db.exec(`CREATE TABLE IF NOT EXISTS _migrations (
    name TEXT PRIMARY KEY,
    applied_at INTEGER NOT NULL
  )`)
  const applied = new Set<string>(
    (db.prepare('SELECT name FROM _migrations').all() as Array<{ name: string }>).map((r) => r.name)
  )
  const migrations = loadMigrations()
  for (const m of migrations) {
    if (applied.has(m.name)) continue
    logger.info(`Applying migration ${m.name}`)
    const tx = db.transaction(() => {
      db.exec(m.sql)
      db.prepare('INSERT INTO _migrations(name, applied_at) VALUES (?, ?)').run(
        m.name,
        Date.now()
      )
    })
    tx()
  }
}