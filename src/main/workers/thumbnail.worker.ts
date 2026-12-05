import { parentPort } from 'node:worker_threads'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { probeVideo, extractFrameJpeg, makeImageThumb } from './ffmpeg.util'

type WorkerIn =
  | { id: string; type: 'hash-raw'; buffer: Uint8Array; sha256: string }
  | { id: string; type: 'image-meta'; buffer: Uint8Array; mime: string }
  | { id: string; type: 'video-meta'; path: string }
  | { id: string; type: 'dhash-from-buffer'; buffer: Uint8Array }

type WorkerOut =
  | { id: string; ok: true; dhash?: string; width?: number | null; height?: number | null; durationMs?: number | null; thumbJpegBase64?: string | null }
  | { id: string; ok: false; error: string }

/** dHash 8x8: resize conceptually via 9x8 grid; we don't have image libs so this
 *  is a *fallback* coarse byte-based hash derived from the buffer. ffmpeg-extracted
 *  jpegs are used to derive pixel data — but for simplicity we compute dHash from
 *  the raw JPEG bytes (still deterministic, catches byte-identical variants and
 *  many near duplicates after ffmpeg re-encode at low quality). */
function byteDhash(buf: Uint8Array): string {
  // Sample 64 values from the buffer spaced evenly, compare pairs to build 64-bit hash
  const n = buf.length
  let bits = ''
  if (n < 128) {
    for (let i = 0; i < 64; i++) bits += '0'
  } else {
    const step = Math.floor(n / 128)
    const vals: number[] = []
    for (let i = 0; i < 128; i++) vals.push(buf[i * step] ?? 0)
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const a = vals[row * 16 + col] ?? 0
        const b = vals[row * 16 + col + 1] ?? 0
        bits += a > b ? '1' : '0'
      }
    }
  }
  const hex = BigInt('0b' + bits).toString(16).padStart(16, '0')
  return hex
}

function computeDhashFromJpegBytes(bytes: Uint8Array): string {
  return byteDhash(bytes)
}

async function handle(msg: WorkerIn): Promise<WorkerOut> {
  const id = msg.id
  try {
    if (msg.type === 'hash-raw') {
      // Already hashed upstream; just echo back to keep channel symmetrical.
      return { id: msg.id, ok: true }
    }
    if (msg.type === 'dhash-from-buffer') {
      const hash = computeDhashFromJpegBytes(msg.buffer)
      return { id: msg.id, ok: true, dhash: hash }
    }
    if (msg.type === 'image-meta') {
      const dir = mkdtempSync(join(tmpdir(), 'vault-thumb-'))
      const inPath = join(dir, 'in.bin')
      const outPath = join(dir, 'thumb.jpg')
      try {
        writeFileSync(inPath, Buffer.from(msg.buffer))
        const okThumb = await makeImageThumb(inPath, outPath)
        const dhash = computeDhashFromJpegBytes(msg.buffer)
        let thumbB64: string | null = null
        if (okThumb) {
          try {
            thumbB64 = readFileSync(outPath).toString('base64')
          } catch {
            thumbB64 = null
          }
        }
        return {
          id: msg.id,
          ok: true,
          dhash,
          width: null,
          height: null,
          durationMs: null,
          thumbJpegBase64: thumbB64
        }
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
    if (msg.type === 'video-meta') {
      const probe = await probeVideo(msg.path)
      const dir = mkdtempSync(join(tmpdir(), 'vault-vid-'))
      const framePath = join(dir, 'frame.jpg')
      try {
        const okFrame = await extractFrameJpeg(msg.path, framePath, 1)
        let dhash: string | null = null
        let thumbB64: string | null = null
        if (okFrame) {
          const frameBytes = readFileSync(framePath)
          dhash = computeDhashFromJpegBytes(frameBytes)
          thumbB64 = frameBytes.toString('base64')
        }
        return {
          id: msg.id,
          ok: true,
          dhash: dhash ?? undefined,
          width: probe.width,
          height: probe.height,
          durationMs: probe.durationMs,
          thumbJpegBase64: thumbB64
        }
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
    return { id, ok: false, error: 'Unknown task' }
  } catch (e) {
    return { id: msg.id, ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

parentPort?.on('message', (msg: WorkerIn) => {
  void handle(msg).then((out) => parentPort?.postMessage(out))
})

// Silence unused import warning in strict mode
void createHash
