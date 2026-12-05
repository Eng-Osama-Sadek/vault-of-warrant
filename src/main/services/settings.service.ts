import { SettingsRepo } from '../repositories/settings.repo'
import { defaultStorageRoot } from '../util/paths'
import type { AppSettings } from '@shared/types'

export class SettingsService {
  private repo = new SettingsRepo()

  get(): AppSettings {
    const all = this.repo.getAll()
    const storageRaw = all['storage.path'] ?? ''
    return {
      storagePath: storageRaw && storageRaw.length > 0 ? storageRaw : defaultStorageRoot(),
      maxFileSizeBytes: Number(all['max.file.size.bytes'] ?? '2147483648'),
      authLockoutAttempts: Number(all['auth.lockout.attempts'] ?? '5'),
      authLockoutMinutes: Number(all['auth.lockout.minutes'] ?? '15'),
      authIdleLockMinutes: Number(all['auth.idle.lock.minutes'] ?? '15'),
      uiLang: (all['ui.lang'] as 'ar' | 'en') ?? 'ar',
      uiTheme: (all['ui.theme'] as 'dark' | 'light' | 'system') ?? 'dark',
      nearDuplicateThreshold: Number(all['dedup.near.duplicate.threshold'] ?? '8')
    }
  }

  update(patch: Partial<AppSettings>): AppSettings {
    if (patch.storagePath !== undefined) this.repo.set('storage.path', patch.storagePath)
    if (patch.maxFileSizeBytes !== undefined)
      this.repo.set('max.file.size.bytes', String(patch.maxFileSizeBytes))
    if (patch.authLockoutAttempts !== undefined)
      this.repo.set('auth.lockout.attempts', String(patch.authLockoutAttempts))
    if (patch.authLockoutMinutes !== undefined)
      this.repo.set('auth.lockout.minutes', String(patch.authLockoutMinutes))
    if (patch.authIdleLockMinutes !== undefined)
      this.repo.set('auth.idle.lock.minutes', String(patch.authIdleLockMinutes))
    if (patch.uiLang !== undefined) this.repo.set('ui.lang', patch.uiLang)
    if (patch.uiTheme !== undefined) this.repo.set('ui.theme', patch.uiTheme)
    if (patch.nearDuplicateThreshold !== undefined)
      this.repo.set('dedup.near.duplicate.threshold', String(patch.nearDuplicateThreshold))
    return this.get()
  }

  storageRoot(): string {
    return this.get().storagePath
  }
}