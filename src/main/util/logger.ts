import { app } from 'electron'
import { createWriteStream, mkdirSync, type WriteStream } from 'node:fs'
import { join } from 'node:path'

type Level = 'debug' | 'info' | 'warn' | 'error'

let stream: WriteStream | null = null

function ensureStream(): WriteStream | null {
  if (stream) return stream
  try {
    const dir = join(app.getPath('userData'), 'logs')
    mkdirSync(dir, { recursive: true })
    stream = createWriteStream(join(dir, 'app.log'), { flags: 'a' })
    return stream
  } catch {
    return null
  }
}

function write(level: Level, msg: string, meta?: unknown): void {
  const ts = new Date().toISOString()
  const line = `[${ts}] [${level}] ${msg}${meta ? ' ' + safeJson(meta) : ''}\n`
  if (level === 'error') console.error(line.trimEnd()) // eslint-disable-line no-console
  else if (level === 'warn') console.warn(line.trimEnd()) // eslint-disable-line no-console
  else console.log(line.trimEnd()) // eslint-disable-line no-console
  const s = ensureStream()
  if (s) s.write(line)
}

function safeJson(v: unknown): string {
  try {
    return JSON.stringify(v)
  } catch {
    return '[unserializable]'
  }
}

export const logger = {
  debug: (m: string, meta?: unknown) => write('debug', m, meta),
  info: (m: string, meta?: unknown) => write('info', m, meta),
  warn: (m: string, meta?: unknown) => write('warn', m, meta),
  error: (m: string, meta?: unknown) => write('error', m, meta)
}