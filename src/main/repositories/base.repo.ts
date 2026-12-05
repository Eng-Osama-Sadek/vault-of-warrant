import type { Database as DB } from 'better-sqlite3-multiple-ciphers'
import { getDb } from '../db'

export abstract class BaseRepo {
  protected get db(): DB {
    return getDb()
  }
}