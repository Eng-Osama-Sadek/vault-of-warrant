import { createHmac, createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { app } from 'electron'
import archiver from 'archiver'
import AdmZip from 'adm-zip'
import { dbPath, userDataDir } from '../util/paths'
import { cryptoService } from './crypto.service'
import { StorageService } from './storage.service'
import { AuditService } from './audit.service'
import { CasesRepo } from '../repositories/cases.repo'
import { FilesRepo } from '../repositories/files.repo'
import { AppError } from '../util/errors'
import type { BackupManifest, BackupResult, IntegrityReport, RestoreResult } from '@shared/types'

function sha256Buffer(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex')
}

export class BackupService {
  private storage = new StorageService()
  private audit = new AuditService()
  private cases = new CasesRepo()
  private files = new FilesRepo()

  async create(targetPath: string, actorId: string): Promise<BackupResult> {
    await mkdir(join(targetPath, '..'), { recursive: true }).catch(() => undefined)
    const dbBuf = await readFile(dbPath())
    const dbSha = sha256Buffer(dbBuf)

    // Gather file hashes referenced in DB
    const allFiles: Array<{ sha256: string; sizeBytes: number }> = []
    const seen = new Set<string>()
    for (const c of this.cases.list({ limit: 500, offset: 0 }).items) {
      for (const f of this.files.listByCase(c.id)) {
        if (seen.has(f.sha256)) continue
        seen.add(f.sha256)
        allFiles.push({ sha256: f.sha256, sizeBytes: f.sizeBytes })
      }
    }

    const manifestBody: Omit<BackupManifest, 'hmac'> = {
      version: 1,
      createdAt: Date.now(),
      dbSha256: dbSha,
      files: allFiles
    }
    const hmacKey = createHash('sha256').update(cryptoService.deriveDbPassword()).digest()
    const hmac = createHmac('sha256', hmacKey)
      .update(JSON.stringify(manifestBody))
      .digest('hex')
    const manifest: BackupManifest = { ...manifestBody, hmac }

    // Zip: manifest.json + vault.db + storage/**
    const zipPath = targetPath.endsWith('.vaultbak') ? targetPath : `${targetPath}.vaultbak`
    const output = createWriteStream(zipPath)
    const archive = archiver('zip', { zlib: { level: 6 } })
    const done = new Promise<void>((resolve, reject) => {
      output.on('close', () => resolve())
      output.on('error', reject)
      archive.on('error', reject)
    })
    archive.pipe(output)
    archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' })
    archive.append(dbBuf, { name: 'vault.db' })
    for (const f of allFiles) {
      const abs = this.storage.absPathForSha(f.sha256)
      try {
        await stat(abs)
        archive.file(abs, { name: `storage/${f.sha256.slice(0, 2)}/${f.sha256.slice(2, 4)}/${f.sha256}.enc` })
      } catch {
        // Skip missing files; verification will catch it.
      }
    }
    await archive.finalize()
    await done

    this.audit.record({
      actorId,
      action: 'backup.create',
      entity: 'backup',
      entityId: zipPath,
      details: { files: allFiles.length, dbSha }
    })
    return { filePath: zipPath, totalFiles: allFiles.length, totalBytes: dbBuf.length }
  }

  async verify(sourcePath: string): Promise<IntegrityReport> {
    try {
      const zip = new AdmZip(sourcePath)
      const manifestEntry = zip.getEntry('manifest.json')
      if (!manifestEntry) {
        return { ok: false, missingFiles: [], corruptedFiles: [], dbOk: false, message: 'manifest.json مفقود' }
      }
      const manifest = JSON.parse(manifestEntry.getData().toString('utf8')) as BackupManifest
      const hmacKey = createHash('sha256').update(cryptoService.deriveDbPassword()).digest()
      const { hmac, ...body } = manifest
      const expect = createHmac('sha256', hmacKey).update(JSON.stringify(body)).digest('hex')
      if (expect !== hmac) {
        return { ok: false, missingFiles: [], corruptedFiles: [], dbOk: false, message: 'توقيع HMAC غير مطابق' }
      }
      const dbEntry = zip.getEntry('vault.db')
      let dbOk = false
      if (dbEntry) {
        const dbSha = sha256Buffer(dbEntry.getData())
        dbOk = dbSha === manifest.dbSha256
      }
      const missing: string[] = []
      const corrupted: string[] = []
      for (const f of manifest.files) {
        const name = `storage/${f.sha256.slice(0, 2)}/${f.sha256.slice(2, 4)}/${f.sha256}.enc`
        const entry = zip.getEntry(name)
        if (!entry) {
          missing.push(f.sha256)
          continue
        }
        const buf = entry.getData()
        if (buf.length !== f.sizeBytes) corrupted.push(f.sha256)
      }
      return {
        ok: dbOk && missing.length === 0 && corrupted.length === 0,
        missingFiles: missing,
        corruptedFiles: corrupted,
        dbOk,
        message: dbOk ? 'تم فحص النسخة' : 'قاعدة البيانات غير مطابقة'
      }
    } catch (e) {
      return {
        ok: false,
        missingFiles: [],
        corruptedFiles: [],
        dbOk: false,
        message: e instanceof Error ? e.message : 'فشل الفحص'
      }
    }
  }

  async restore(sourcePath: string, actorId: string): Promise<RestoreResult> {
    const zip = new AdmZip(sourcePath)
    const manifestEntry = zip.getEntry('manifest.json')
    if (!manifestEntry) throw new AppError('VALIDATION', 'manifest.json مفقود')
    const manifest = JSON.parse(manifestEntry.getData().toString('utf8')) as BackupManifest

    // Safety: app must be restarted after restore. We restore into a sidecar dir.
    const targetDir = join(userDataDir(), `restore-${Date.now()}`)
    await mkdir(targetDir, { recursive: true })
    zip.extractAllTo(targetDir, true)

    // Copy storage files by SHA into current storage root
    const storageRoot = this.storage.root()
    let restored = 0
    let skipped = 0
    const errors: string[] = []
    for (const f of manifest.files) {
      try {
        const rel = `${f.sha256.slice(0, 2)}/${f.sha256.slice(2, 4)}/${f.sha256}.enc`
        const src = join(targetDir, 'storage', rel)
        const dst = join(storageRoot, rel)
        await mkdir(join(dst, '..'), { recursive: true })
        await pipeline(createReadStream(src), createWriteStream(dst))
        restored++
      } catch (e) {
        skipped++
        errors.push(String(e))
      }
    }

    await rm(targetDir, { recursive: true, force: true }).catch(() => undefined)

    this.audit.record({
      actorId,
      action: 'backup.restore',
      entity: 'backup',
      entityId: sourcePath,
      details: { restored, skipped, dbSha: manifest.dbSha256, note: 'DB not replaced at runtime; ship vault.db manually.' }
    })
    return { restored, skipped, errors }
  }
}

export const backupService = new BackupService()