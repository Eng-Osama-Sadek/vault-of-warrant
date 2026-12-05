import { BaseRepo } from './base.repo'

export interface UserRow {
  id: string
  username: string
  display_name: string
  password_hash: string
  role: 'admin' | 'employee' | 'viewer'
  failed_logins: number
  locked_until: number | null
  is_active: number
  created_at: number
  updated_at: number
}

export class UsersRepo extends BaseRepo {
  findByUsername(username: string): UserRow | undefined {
    return this.db
      .prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE')
      .get(username) as UserRow | undefined
  }

  findById(id: string): UserRow | undefined {
    return this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
  }

  count(): number {
    return (this.db.prepare('SELECT count(*) as n FROM users').get() as { n: number }).n
  }

  insert(u: {
    id: string
    username: string
    displayName: string
    passwordHash: string
    role: 'admin' | 'employee' | 'viewer'
  }): void {
    const now = Date.now()
    this.db
      .prepare(
        `INSERT INTO users(id, username, display_name, password_hash, role,
           failed_logins, locked_until, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, NULL, 1, ?, ?)`
      )
      .run(u.id, u.username, u.displayName, u.passwordHash, u.role, now, now)
  }

  updateFailedLogins(id: string, count: number, lockedUntil: number | null): void {
    this.db
      .prepare('UPDATE users SET failed_logins = ?, locked_until = ?, updated_at = ? WHERE id = ?')
      .run(count, lockedUntil, Date.now(), id)
  }

  updatePasswordHash(id: string, hash: string): void {
    this.db
      .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .run(hash, Date.now(), id)
  }

  setActive(id: string, active: boolean): void {
    this.db
      .prepare('UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?')
      .run(active ? 1 : 0, Date.now(), id)
  }

  list(): UserRow[] {
    return this.db.prepare('SELECT * FROM users ORDER BY created_at ASC').all() as UserRow[]
  }
}