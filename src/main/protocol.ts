import { protocol } from 'electron'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { FilesRepo } from './repositories/files.repo'
import { StorageService } from './services/storage.service'
import { PROTOCOL_SCHEME } from '@shared/constants'

export function registerVaultScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: PROTOCOL_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true
      }
    }
  ])
}

/** URL forms:
 *   vault://file/<fileId>       — decrypt-streams any file by id (range supported)
 *   vault://thumb/<sha256>      — serves the webp thumbnail for a sha256
 */
export function installVaultProtocol(): void {
  const files = new FilesRepo()
  const storage = new StorageService()

  protocol.handle(PROTOCOL_SCHEME, async (request) => {
    try {
      const url = new URL(request.url)
      const host = url.hostname
      if (host === 'thumb') {
        const sha = url.pathname.replace(/^\//, '')
        if (!/^[a-f0-9]{64}$/i.test(sha)) return new Response('bad sha', { status: 400 })
        const rel = `thumbs/${sha}.webp`
        const abs = storage.thumbnailAbs(rel)
        if (!existsSync(abs)) return new Response('not found', { status: 404 })
        const buf = await import('node:fs/promises').then((m) => m.readFile(abs))
        return new Response(new Uint8Array(buf), { status: 200, headers: { 'content-type': 'image/webp' } })
      }
      if (host === 'file') {
        const fileId = url.pathname.replace(/^\//, '')
        const meta = files.get(fileId)
        if (!meta) return new Response('not found', { status: 404 })
        const plain = storage.readDecrypted(meta.sha256)
        const total = plain.length
        const range = request.headers.get('range')
        if (range) {
          const m = /bytes=(\d+)-(\d*)/.exec(range)
          if (!m) return new Response('bad range', { status: 416 })
          const start = Number(m[1])
          const end = m[2] ? Number(m[2]) : total - 1
          if (start >= total || end >= total || start > end) {
            return new Response('range invalid', { status: 416, headers: { 'content-range': `bytes */${total}` } })
          }
          const chunk = plain.subarray(start, end + 1)
          return new Response(new Uint8Array(chunk), {
            status: 206,
            headers: {
              'content-type': meta.mime,
              'content-length': String(chunk.length),
              'content-range': `bytes ${start}-${end}/${total}`,
              'accept-ranges': 'bytes'
            }
          })
        }
        return new Response(new Uint8Array(plain), {
          status: 200,
          headers: {
            'content-type': meta.mime,
            'content-length': String(total),
            'accept-ranges': 'bytes'
          }
        })
      }
      return new Response('unknown host', { status: 400 })
    } catch (e) {
      return new Response(e instanceof Error ? e.message : 'error', { status: 500 })
    }
  })
}

// Silence unused imports if protocol path doesn't use them
void createReadStream
void statSync