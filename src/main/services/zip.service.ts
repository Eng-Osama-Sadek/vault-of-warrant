import archiver from 'archiver'
import { createWriteStream } from 'node:fs'
import { FilesRepo } from '../repositories/files.repo'
import { CasesRepo } from '../repositories/cases.repo'
import { StorageService } from './storage.service'
import { AppError } from '../util/errors'
import { AuditService } from './audit.service'

export class ZipService {
  private files = new FilesRepo()
  private cases = new CasesRepo()
  private storage = new StorageService()
  private audit = new AuditService()

  async exportCaseZip(caseId: string, targetPath: string, actorId: string): Promise<{ filePath: string; files: number }> {
    const c = this.cases.get(caseId)
    if (!c) throw new AppError('NOT_FOUND', 'الحالة غير موجودة')
    const list = this.files.listByCase(caseId)
    const output = createWriteStream(targetPath)
    const archive = archiver('zip', { zlib: { level: 6 } })
    const done = new Promise<void>((resolve, reject) => {
      output.on('close', () => resolve())
      archive.on('error', reject)
    })
    archive.pipe(output)
    for (const f of list) {
      const plain = this.storage.readDecrypted(f.sha256)
      archive.append(plain, { name: `${f.kind}/${f.originalName}` })
    }
    const meta = {
      id: c.id,
      accusedName: c.accusedName,
      nationalId: c.nationalId,
      incidentDate: c.incidentDate,
      policeReport: c.policeReport,
      location: c.location,
      notes: c.notes,
      uploadStatus: c.uploadStatus,
      uploadedAt: c.uploadedAt,
      uploadRef: c.uploadRef
    }
    archive.append(JSON.stringify(meta, null, 2), { name: 'case.json' })
    await archive.finalize()
    await done
    this.audit.record({ actorId, action: 'files.exportCaseZip', entity: 'case', entityId: caseId })
    return { filePath: targetPath, files: list.length }
  }

  async exportSingleFile(fileId: string, targetPath: string, actorId: string): Promise<{ filePath: string }> {
    const f = this.files.get(fileId)
    if (!f) throw new AppError('NOT_FOUND', 'الملف غير موجود')
    const plain = this.storage.readDecrypted(f.sha256)
    await new Promise<void>((resolve, reject) => {
      const ws = createWriteStream(targetPath)
      ws.on('finish', () => resolve())
      ws.on('error', reject)
      ws.end(plain)
    })
    this.audit.record({ actorId, action: 'files.exportSingle', entity: 'file', entityId: fileId })
    return { filePath: targetPath }
  }
}

export const zipService = new ZipService()