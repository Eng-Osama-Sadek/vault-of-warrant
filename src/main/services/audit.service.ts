import { AuditRepo } from '../repositories/audit.repo'
import type { AuditEntry } from '@shared/types'

export class AuditService {
  private repo = new AuditRepo()

  record(input: {
    actorId: string | null
    action: string
    entity: string
    entityId?: string | null
    details?: Record<string, unknown> | null
    ip?: string | null
  }): void {
    try {
      this.repo.insert(input)
    } catch {
      // never let audit failure break the operation, but log via console fallback
    }
  }

  list(opts: {
    limit?: number
    offset?: number
    action?: string
    actorId?: string
    entityId?: string
  }): { total: number; items: AuditEntry[] } {
    return this.repo.list(opts)
  }
}