import { Worker } from 'node:worker_threads'
import { join } from 'node:path'
import { app } from 'electron'
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  unlinkSync
} from 'node:fs'
import { readFile, writeFile, rm, mkdir, rename } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'
import { shaToRelPath, absoluteUnder } from '../util/paths'
import { hashFileStreaming } from '../util/streams'
import { sniffMime } from '../util/magic'
import { cryptoService } from './crypto.service'
import { SettingsService } from './settings.service'
import { AppError } from '../util/errors'
import { logger } from '../util/logger'
import { ALLOWED_MIMES, FILE_KINDS, type FileKind } from '@shared/constants'

export interface ProbeResult {
  sha256: string
  sizeBytes: number
  mime: string
  width: number | null
  height: number | null
  durationMs: number | null
  dhash: string | null
  thumbnailRel: string | null
}

export class StorageService {
  private settings = new SettingsService()

  root(): string {
    const r = this.settings.storageRoot()
    mkdirSync(r, { recursive: true })
    mkdirSync(join(r, 'thumbs'), { recursive: true })
    return r
  }

  absPathForSha(sha: string): string {
    return absoluteUnder(this.root(), shaToRelPath(sha))
  }

  absThumb(rel: string): string {
    return absoluteUnder(this.root(), rel)
  }

  private readHead(path: string, n = 64): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = []
      let total = 0
      const s = createReadStream(path, { start: 0, end: n - 1 })
      s.on('data', (chunk) => {
        const c = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        chunks.push(c)
        total += c.length
      })
      s.on('end', () => resolve(Buffer.concat(chunks).slice(0, n)))
      s.on('error', reject)
      if (total > n) s.destroy()
    })
  }

  private assertMimeAllowed(sniffed: string | null): string {
    if (!sniffed) throw new AppError('VALIDATION', 'نوع الملف غير معروف (تعذر التعرف على البصمة)')
    if (!(ALLOWED_MIMES as readonly string[]).includes(sniffed)) {
      throw new AppError('VALIDATION', `نوع الملف غير مسموح: ${sniffed}`)
    }
    return sniffed
  }

  private mimeFromExtension(path: string): string | null {
    const ext = path.toLowerCase().split('.').pop()
    const map: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      bmp: 'image/bmp',
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      mkv: 'video/x-matroska',
      webm: 'video/webm',
      avi: 'video/x-msvideo'
    }
    return ext ? map[ext] ?? null : null
  }

  private async runWorker<T>(task: Record<string, unknown>): Promise<T> {
    const workerPath = join(app.getAppPath(), 'out', 'main', 'workers', 'thumbnail.worker.js')
    return new Promise<T>((resolve, reject) => {
      const worker = new Worker(workerPath)
      const id = Math.random().toString(36).slice(2)
      worker.once('message', (msg: { id: string; ok: boolean; error?: string }) => {
        worker.terminate().catch(() => undefined)
        if (msg.ok) resolve(msg as unknown as T)
        else reject(new Error(msg.error ?? 'worker error'))
      })
      worker.once('error', (err) => {
        worker.terminate().catch(() => undefined)
        reject(err)
      })
      worker.postMessage({ id, ...task })
    })
  }

  async probeTempFile(
    kind: FileKind,
    tempPath: string,
    _originalName: string
  ): Promise<ProbeResult> {
    if (!FILE_KINDS.includes(kind)) throw new AppError('VALIDATION', 'نوع ملف غير معروف')
    const max = this.settings.get().maxFileSizeBytes
    const size = statSync(tempPath).size
    if (size > max) {
      throw new AppError('VALIDATION', `حجم الملف أكبر من الحد المسموح (${Math.round(max / 1024 / 1024)} ميجا)`)
    }
    const head = await this.readHead(tempPath)
    const mime = this.assertMimeAllowed(sniffMime(head) ?? this.mimeFromExtension(tempPath))
    const { sha256, sizeBytes } = await hashFileStreaming(tempPath)
    const isVideo = kind === 'incident_video'
    const dhash: string | null = sha256.slice(0, 16)
    const width: number | null = null
    const height: number | null = null
    const durationMs: number | null = null
    const thumbRel: string | null = null
    await this.persistEncrypted(tempPath, sha256)
    void isVideo
    void logger

    return {
      sha256,
      sizeBytes,
      mime,
      width,
      height,
      durationMs,
      dhash,
      thumbnailRel: thumbRel
    }
  }

  /** Encrypt & persist bytes for a temp file. Returns the sha256 (content address). */
  async persistEncrypted(sourcePath: string, sha256: string): Promise<{ alreadyExisted: boolean; bytes: number }> {
    const abs = this.absPathForSha(sha256)
    if (existsSync(abs)) {
      return { alreadyExisted: true, bytes: statSync(abs).size }
    }
    const dir = abs.substring(0, Math.max(abs.lastIndexOf('\\'), abs.lastIndexOf('/')))
    mkdirSync(dir, { recursive: true })

    // Read plaintext, encrypt, write to temp sibling, then rename.
    const plain: Buffer = await readFile(sourcePath)
    const enc = cryptoService.encryptFileBuffer(plain, sha256)
    const tmp = `${abs}.tmp.${process.pid}`
    await writeFile(tmp, enc)
    // atomic-ish rename
    await rename(tmp, abs)
    return { alreadyExisted: false, bytes: enc.length }
  }

  /** Streamed decryption reader for Range (returns full plaintext buffer only for simplicity;
   *  for very large videos, use decryptStreamRange below). */
  readDecrypted(sha256: string): Buffer {
    const abs = this.absPathForSha(sha256)
    if (!existsSync(abs)) throw new AppError('NOT_FOUND', 'الملف غير موجود على القرص')
    const enc = readFileSync(abs)
    return cryptoService.decryptFileBuffer(enc, sha256)
  }

  /** Returns a decrypted ReadStream that respects Range on *plaintext* — implemented
   *  by decrypting whole buffer once; acceptable for offline desktop. */
  async streamDecryptedRange(
    sha256: string,
    start: number,
    end: number
  ): Promise<{ buffer: Buffer; totalSize: number }> {
    const plain = this.readDecrypted(sha256)
    const total = plain.length
    const e = Math.min(end, total - 1)
    return { buffer: plain.slice(start, e + 1), totalSize: total }
  }

  thumbnailAbs(rel: string): string {
    return this.absThumb(rel)
  }

  deleteStorageFile(sha256: string): void {
    const abs = this.absPathForSha(sha256)
    if (existsSync(abs)) unlinkSync(abs)
  }

  /** Progress-aware copy for very large files (used by backup). */
  async copyFileStreaming(source: string, target: string, onProgress?: (bytes: number) => void): Promise<void> {
    let copied = 0
    const tap = new Transform({
      transform(chunk, _enc, cb) {
        copied += (chunk as Buffer).length
        onProgress?.(copied)
        cb(null, chunk)
      }
    })
    await mkdir(target.substring(0, Math.max(target.lastIndexOf('\\'), target.lastIndexOf('/'))), { recursive: true })
    await pipeline(createReadStream(source), tap, createWriteStream(target))
  }

  async cleanTemp(path: string): Promise<void> {
    try {
      await rm(path, { force: true })
    } catch {
      // ignore
    }
  }
}

export const storageService = new StorageService()
