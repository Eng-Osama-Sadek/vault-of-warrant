import { BaseRepo } from './base.repo'

export class DedupRepo extends BaseRepo {
  insertOverride(input: {
    id: string
    newSha256: string
    existingFileId: string
    reason: string
    approvedBy: string
  }): void {
    this.db
      .prepare(
        `INSERT INTO dedup_overrides(id, new_sha256, existing_file, reason, approved_by, created_at)
         VALUES (?,?,?,?,?,?)`
      )
      .run(
        input.id,
        input.newSha256,
        input.existingFileId,
        input.reason,
        input.approvedBy,
        Date.now()
      )
  }

  hasOverride(newSha256: string, existingFileId: string): boolean {
    const r = this.db
      .prepare(
        'SELECT 1 as x FROM dedup_overrides WHERE new_sha256 = ? AND existing_file = ? LIMIT 1'
      )
      .get(newSha256, existingFileId) as { x: number } | undefined
    return !!r
  }
}