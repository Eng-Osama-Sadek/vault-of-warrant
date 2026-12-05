import { FilesRepo } from '../repositories/files.repo'
import { CasesRepo } from '../repositories/cases.repo'
import { StorageService } from './storage.service'
import { AppError } from '../util/errors'
import type { FileRecord } from '@shared/types'

export class FilesService {
  private files = new FilesRepo()
  private cases = new CasesRepo()
  private storage = new StorageService()

  get(fileId: string): FileRecord {
    const f = this.files.get(fileId)
    if (!f) throw new AppError('NOT_FOUND', 'الملف غير موجود')
    return f
  }

  /** Returns plaintext buffer for a file (for export) */
  readPlainBuffer(fileId: string): Buffer {
    const f = this.get(fileId)
    return this.storage.readDecrypted(f.sha256)
  }
}

export const filesService = new FilesService()