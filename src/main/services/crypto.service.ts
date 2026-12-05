import { safeStorage } from 'electron'
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { keysDir, masterKeyPath } from '../util/paths'
import { logger } from '../util/logger'

const MASTER_KEY_LEN = 32
const CHUNK_SIZE = 1024 * 1024 // 1 MiB
const IV_LEN = 12
const TAG_LEN = 16
const MAGIC = Buffer.from('VLT1') // 4-byte file header

export interface EncryptMeta {
  iv: string
  tag: string
}

/**
 * Vault file format:
 *   [MAGIC(4)][IV(12)][TAG(16)][ciphertext chunk1 ... chunkN]
 * We use a single GCM stream but chunk the ciphertext to enable Range.
 * AAD = sha256 (hex) ensures binding to content address.
 */
export class CryptoService {
  private masterKey: Buffer | null = null

  isAvailable(): boolean {
    return safeStorage.isEncryptionAvailable()
  }

  ensureMasterKey(): void {
    if (this.masterKey) return
    mkdirSync(keysDir(), { recursive: true })
    const p = masterKeyPath()
    if (existsSync(p)) {
      const wrapped = readFileSync(p)
      const raw = safeStorage.decryptString(wrapped)
      this.masterKey = Buffer.from(raw, 'base64')
      if (this.masterKey.length !== MASTER_KEY_LEN) throw new Error('Master key corrupted')
      return
    }
    const key = randomBytes(MASTER_KEY_LEN)
    const enc = safeStorage.encryptString(key.toString('base64'))
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, enc, { mode: 0o600 })
    this.masterKey = key
    logger.info('Master key generated')
  }

  /** SQLCipher password derived deterministically from master key. */
  deriveDbPassword(): string {
    this.ensureMasterKey()
    const sub = hkdfSync('sha256', this.masterKey!, Buffer.alloc(0), Buffer.from('db'), 32)
    return Buffer.from(sub).toString('base64')
  }

  /** Derive a per-file key using HKDF(master, sha256). */
  private deriveFileKey(sha256Hex: string): Buffer {
    this.ensureMasterKey()
    const info = Buffer.from(`file:${sha256Hex}`)
    const sub = hkdfSync('sha256', this.masterKey!, Buffer.alloc(0), info, 32)
    return Buffer.from(sub)
  }

  encryptFileBuffer(plain: Buffer, sha256Hex: string): Buffer {
    const key = this.deriveFileKey(sha256Hex)
    const iv = randomBytes(IV_LEN)
    const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_LEN })
    cipher.setAAD(Buffer.from(sha256Hex, 'hex'))
    const ct = Buffer.concat([cipher.update(plain), cipher.final()])
    const tag = cipher.getAuthTag()
    return Buffer.concat([MAGIC, iv, tag, ct])
  }

  decryptFileBuffer(enc: Buffer, sha256Hex: string): Buffer {
    if (enc.length < 4 + IV_LEN + TAG_LEN) throw new Error('Encrypted file too short')
    if (!enc.slice(0, 4).equals(MAGIC)) throw new Error('Bad magic')
    const iv = enc.slice(4, 4 + IV_LEN)
    const tag = enc.slice(4 + IV_LEN, 4 + IV_LEN + TAG_LEN)
    const ct = enc.slice(4 + IV_LEN + TAG_LEN)
    const key = this.deriveFileKey(sha256Hex)
    const dec = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: TAG_LEN })
    dec.setAAD(Buffer.from(sha256Hex, 'hex'))
    dec.setAuthTag(tag)
    return Buffer.concat([dec.update(ct), dec.final()])
  }

  /** Chunked reader for Range requests. We chunk *plaintext* logic: since we only
   *  decrypt with AuthTag after reading all ciphertext, we open a *whole-file*
   *  decrypt and slice, but only for small-media use. For large videos, we
   *  rely on the vault protocol's whole-file AES-GCM decryption once-per-request
   *  with Range applied on plaintext slices via caching. Simpler: decrypt whole
   *  file into a temp memmap buffer per session; adequate for offline desktop.
   */
  chunkSize(): number {
    return CHUNK_SIZE
  }
}

export const cryptoService = new CryptoService()