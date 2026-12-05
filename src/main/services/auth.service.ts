import argon2 from 'argon2'
import { randomBytes } from 'node:crypto'
import { uuidv7 } from '../util/ids'
import { UsersRepo } from '../repositories/users.repo'
import { SettingsRepo } from '../repositories/settings.repo'
import { AuditService } from './audit.service'
import { AppError } from '../util/errors'
import type { LoginResult, SessionState, UserRecord } from '@shared/types'
import { DEFAULT_ADMIN_PASSWORD, DEFAULT_ADMIN_USERNAME } from '@shared/constants'

const SESSION_TTL_MS = 1000 * 60 * 60 * 12 // 12 hours

interface ActiveSession {
  token: string
  userId: string
  role: 'admin' | 'employee' | 'viewer'
  createdAt: number
  lastSeen: number
  locked: boolean
}

function toUserRecord(r: {
  id: string
  username: string
  display_name: string
  role: 'admin' | 'employee' | 'viewer'
  is_active: number
  created_at: number
  updated_at: number
}): UserRecord {
  return {
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    role: r.role,
    isActive: !!r.is_active,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }
}

export class AuthService {
  private users = new UsersRepo()
  private settings = new SettingsRepo()
  private audit = new AuditService()
  private sessions = new Map<string, ActiveSession>()

  async needsSetup(): Promise<boolean> {
    return this.users.count() === 0
  }

  async ensureDefaultAdmin(): Promise<void> {
    const existing = this.users.findByUsername(DEFAULT_ADMIN_USERNAME)
    if (existing) {
      if (!existing.is_active) this.users.setActive(existing.id, true)
      if (existing.failed_logins !== 0 || existing.locked_until) {
        this.users.updateFailedLogins(existing.id, 0, null)
      }
      return
    }

    await this.setupAdmin({
      username: DEFAULT_ADMIN_USERNAME,
      displayName: DEFAULT_ADMIN_USERNAME,
      password: DEFAULT_ADMIN_PASSWORD
    })
  }

  async setupAdmin(input: { username: string; displayName: string; password: string }): Promise<LoginResult> {
    if (this.users.count() > 0) throw new AppError('CONFLICT', 'Admin already exists')
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1
    })
    const id = uuidv7()
    this.users.insert({
      id,
      username: input.username,
      displayName: input.displayName,
      passwordHash,
      role: 'admin'
    })
    const row = this.users.findById(id)!
    this.audit.record({
      actorId: id,
      action: 'auth.setupAdmin',
      entity: 'user',
      entityId: id,
      details: { username: input.username }
    })
    return this.createSession(toUserRecord(row))
  }

  async login(input: { username: string; password: string }): Promise<LoginResult> {
    const row = this.users.findByUsername(input.username)
    if (!row) throw new AppError('UNAUTHENTICATED', 'بيانات الدخول غير صحيحة')
    if (!row.is_active) throw new AppError('UNAUTHORIZED', 'الحساب معطل')
    const lockAttempts = Number(this.settings.get('auth.lockout.attempts') ?? '5')
    const lockMinutes = Number(this.settings.get('auth.lockout.minutes') ?? '15')
    const now = Date.now()
    if (row.locked_until && row.locked_until > now) {
      throw new AppError('RATE_LIMIT', `الحساب مقفل، حاول بعد ${Math.ceil((row.locked_until - now) / 60000)} دقيقة`)
    }
    const okPassword = await argon2.verify(row.password_hash, input.password).catch(() => false)
    if (!okPassword) {
      const failed = row.failed_logins + 1
      const lockUntil = failed >= lockAttempts ? now + lockMinutes * 60_000 : null
      this.users.updateFailedLogins(row.id, lockUntil ? 0 : failed, lockUntil)
      this.audit.record({
        actorId: row.id,
        action: 'auth.loginFailed',
        entity: 'user',
        entityId: row.id,
        details: { attempts: failed, lockedUntil: lockUntil }
      })
      if (lockUntil) throw new AppError('RATE_LIMIT', 'تم قفل الحساب مؤقتًا بعد محاولات فاشلة')
      throw new AppError('UNAUTHENTICATED', 'بيانات الدخول غير صحيحة')
    }
    this.users.updateFailedLogins(row.id, 0, null)
    const user = toUserRecord(row)
    const session = this.createSession(user)
    this.audit.record({
      actorId: user.id,
      action: 'auth.login',
      entity: 'user',
      entityId: user.id
    })
    return session
  }

  private createSession(user: UserRecord): LoginResult {
    const token = randomBytes(32).toString('hex')
    this.sessions.set(token, {
      token,
      userId: user.id,
      role: user.role,
      createdAt: Date.now(),
      lastSeen: Date.now(),
      locked: false
    })
    return { token, user }
  }

  logout(token: string): void {
    const s = this.sessions.get(token)
    if (s) {
      this.audit.record({
        actorId: s.userId,
        action: 'auth.logout',
        entity: 'user',
        entityId: s.userId
      })
    }
    this.sessions.delete(token)
  }

  lock(token: string): void {
    const s = this.sessions.get(token)
    if (s) s.locked = true
  }

  async unlock(token: string, password: string): Promise<void> {
    const s = this.sessions.get(token)
    if (!s) throw new AppError('UNAUTHENTICATED', 'جلسة غير صالحة')
    const row = this.users.findById(s.userId)
    if (!row) throw new AppError('UNAUTHENTICATED', 'جلسة غير صالحة')
    const ok = await argon2.verify(row.password_hash, password).catch(() => false)
    if (!ok) throw new AppError('UNAUTHENTICATED', 'كلمة المرور غير صحيحة')
    s.locked = false
    s.lastSeen = Date.now()
  }

  authenticate(token: string): { userId: string; role: 'admin' | 'employee' | 'viewer' } {
    const s = this.sessions.get(token)
    if (!s) throw new AppError('UNAUTHENTICATED', 'جلسة غير صالحة')
    if (Date.now() - s.createdAt > SESSION_TTL_MS) {
      this.sessions.delete(token)
      throw new AppError('UNAUTHENTICATED', 'انتهت صلاحية الجلسة')
    }
    if (s.locked) throw new AppError('UNAUTHENTICATED', 'الجلسة مقفلة')
    const idleMinutes = Number(this.settings.get('auth.idle.lock.minutes') ?? '15')
    if (Date.now() - s.lastSeen > idleMinutes * 60_000) {
      s.locked = true
      throw new AppError('UNAUTHENTICATED', 'انتهت جلسة الخمول')
    }
    s.lastSeen = Date.now()
    return { userId: s.userId, role: s.role }
  }

  requireRole(token: string, roles: Array<'admin' | 'employee' | 'viewer'>): { userId: string; role: 'admin' | 'employee' | 'viewer' } {
    const ctx = this.authenticate(token)
    if (!roles.includes(ctx.role)) throw new AppError('UNAUTHORIZED', 'صلاحية غير كافية')
    return ctx
  }

  me(token: string): UserRecord {
    const ctx = this.authenticate(token)
    const row = this.users.findById(ctx.userId)
    if (!row) throw new AppError('UNAUTHENTICATED', 'جلسة غير صالحة')
    return toUserRecord(row)
  }

  async changePassword(token: string, input: { currentPassword: string; newPassword: string }): Promise<void> {
    const ctx = this.authenticate(token)
    const row = this.users.findById(ctx.userId)
    if (!row) throw new AppError('UNAUTHENTICATED', 'جلسة غير صالحة')
    const ok = await argon2.verify(row.password_hash, input.currentPassword).catch(() => false)
    if (!ok) throw new AppError('UNAUTHENTICATED', 'كلمة المرور الحالية غير صحيحة')
    const hash = await argon2.hash(input.newPassword, { type: argon2.argon2id })
    this.users.updatePasswordHash(row.id, hash)
    this.audit.record({
      actorId: row.id,
      action: 'auth.changePassword',
      entity: 'user',
      entityId: row.id
    })
  }

  listUsers(token: string): UserRecord[] {
    this.requireRole(token, ['admin'])
    return this.users.list().map(toUserRecord)
  }

  async createUser(
    token: string,
    input: { username: string; displayName: string; password: string; role: 'admin' | 'employee' | 'viewer' }
  ): Promise<UserRecord> {
    const ctx = this.requireRole(token, ['admin'])
    if (this.users.findByUsername(input.username)) {
      throw new AppError('CONFLICT', 'اسم المستخدم موجود بالفعل')
    }
    const hash = await argon2.hash(input.password, { type: argon2.argon2id })
    const id = uuidv7()
    this.users.insert({
      id,
      username: input.username,
      displayName: input.displayName,
      passwordHash: hash,
      role: input.role
    })
    this.audit.record({
      actorId: ctx.userId,
      action: 'auth.createUser',
      entity: 'user',
      entityId: id,
      details: { username: input.username, role: input.role }
    })
    return toUserRecord(this.users.findById(id)!)
  }

  setUserActive(token: string, input: { userId: string; isActive: boolean }): void {
    const ctx = this.requireRole(token, ['admin'])
    this.users.setActive(input.userId, input.isActive)
    this.audit.record({
      actorId: ctx.userId,
      action: 'auth.setUserActive',
      entity: 'user',
      entityId: input.userId,
      details: { isActive: input.isActive }
    })
  }

  idleMinutes(): number {
    return Number(this.settings.get('auth.idle.lock.minutes') ?? '15')
  }

  sessionState(token: string | null): SessionState {
    if (!token) return { user: null, token: null, idleLockMinutes: this.idleMinutes() }
    const s = this.sessions.get(token)
    if (!s) return { user: null, token: null, idleLockMinutes: this.idleMinutes() }
    const row = this.users.findById(s.userId)
    return {
      user: row ? toUserRecord(row) : null,
      token,
      idleLockMinutes: this.idleMinutes()
    }
  }

}

export const authService = new AuthService()