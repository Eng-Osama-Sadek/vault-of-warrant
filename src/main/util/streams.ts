import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { Stats } from 'node:fs'

export interface HashAndSize {
  sha256: string
  sizeBytes: number
}

export async function hashFileStreaming(path: string): Promise<HashAndSize> {
  const info: Stats = await stat(path)
  const h = createHash('sha256')
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(path, { highWaterMark: 1024 * 1024 })
    stream.on('data', (chunk) => h.update(chunk))
    stream.on('end', () => resolve())
    stream.on('error', reject)
  })
  return { sha256: h.digest('hex'), sizeBytes: info.size }
}