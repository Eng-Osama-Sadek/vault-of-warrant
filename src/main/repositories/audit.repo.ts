import { BaseRepo } from './base.repo'
import type { AuditEntry } from '@shared/types'

interface AuditRow {
  id: number
  actor_id: string | null
  action: string
  entity: string
  entity_id: string | null
  details: string | null
  ip: string | null
  created_at: number
}

function toEntry(r: AuditRow): AuditEntry {
  let details: Record<string, unknown> | null = null
  if (r.details) {
    try {
      details = JSON.parse(r.details) as Record<string, unknown>
    } catch {
      details = null
    }
  }
  return {
    id: r.id,
    actorId: r.actor_id,
    action: r.action,
    entity: r.entity,
    entityId: r.entity_id,
    details,
    createdAt: r.created_at
  }
}

export class AuditRepo extends BaseRepo {
  insert(input: {
    actorId: string | null
    action: string
    entity: string
    entityId?: string | null
    details?: Record<string, unknown> | null
    ip?: string | null
  }): void {
    this.db
      .prepare(
        `INSERT INTO audit_log(actor_id, action, entity, entity_id, details, ip, created_at)
         VALUES (?,?,?,?,?,?,?)`
      )
      .run(
        input.actorId,
        input.action,
        input.entity,
        input.entityId ?? null,
        input.details ? JSON.stringify(input.details) : null,
        input.ip ?? null,
        Date.now()
      )
  }

  list(opts: { limit?: number; offset?: number; action?: string; actorId?: string; entityId?: string }): {
    total: number
    items: AuditEntry[]
  } {
    const clauses: string[] = []
    const params: unknown[] = []
    if (opts.action) {
      clauses.push('action = ?')
      params.push(opts.action)
    }
    if (opts.actorId) {
      clauses.push('actor_id = ?')
      params.push(opts.actorId)
    }
    if (opts.entityId) {
      clauses.push('entity_id = ?')
      params.push(opts.entityId)
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
    const limit = Math.min(opts.limit ?? 200, 1000)
    const offset = opts.offset ?? 0
    const total = (
      this.db.prepare(`SELECT count(*) as n FROM audit_log ${where}`).get(...params) as {
        n: number
      }
    ).n
    const rows = this.db
      .prepare(`SELECT * FROM audit_log ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset) as AuditRow[]
    return { total, items: rows.map(toEntry) }
  }
}