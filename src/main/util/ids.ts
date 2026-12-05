import { randomBytes, randomUUID } from 'node:crypto'

/** UUID v7-ish: time-ordered UUID using random tail. */
export function uuidv7(): string {
  const now = Date.now()
  const buf = Buffer.alloc(16)
  // 48-bit timestamp
  const ts = BigInt(now)
  buf[0] = Number((ts >> 40n) & 0xffn)
  buf[1] = Number((ts >> 32n) & 0xffn)
  buf[2] = Number((ts >> 24n) & 0xffn)
  buf[3] = Number((ts >> 16n) & 0xffn)
  buf[4] = Number((ts >> 8n) & 0xffn)
  buf[5] = Number(ts & 0xffn)
  const rand = randomBytes(10)
  rand.copy(buf, 6)
  // version 7
  buf[6] = ((buf[6] ?? 0) & 0x0f) | 0x70
  // variant
  buf[8] = ((buf[8] ?? 0) & 0x3f) | 0x80
  const hex = buf.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function shortId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 12)
}