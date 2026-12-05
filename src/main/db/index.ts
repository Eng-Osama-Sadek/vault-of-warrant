import Database from 'better-sqlite3-multiple-ciphers'
import type { Database as DB } from 'better-sqlite3-multiple-ciphers'
import { dbPath } from '../util/paths'
import { logger } from '../util/logger'
import { runMigrations } from './migrate'

let instance: DB | null = null

export interface OpenDbOptions {
  encryptionKey: string
}

export function openDatabase(opts: OpenDbOptions): DB {
  if (instance) return instance
  const file = dbPath()
  logger.info('Opening database', { file })
  const db = new Database(file)
  db.pragma(`cipher='sqlcipher'`)
  db.pragma(`key='${opts.encryptionKey.replace(/'/g, "''")}'`)
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  // Smoke: will throw if key wrong
  db.prepare('SELECT count(*) FROM sqlite_master').get()
  runMigrations(db)
  instance = db
  return db
}

export function getDb(): DB {
  if (!instance) throw new Error('Database not opened')
  return instance
}

export function closeDatabase(): void {
  if (instance) {
    try {
      instance.close()
    } catch (e) {
      logger.warn('DB close failed', { e: String(e) })
    }
    instance = null
  }
}