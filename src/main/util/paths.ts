import { app } from 'electron'
import { join, resolve } from 'node:path'

export function userDataDir(): string {
  return app.getPath('userData')
}

export function dbPath(): string {
  return join(userDataDir(), 'vault.db')
}

export function keysDir(): string {
  return join(userDataDir(), 'keys')
}

export function masterKeyPath(): string {
  return join(keysDir(), 'master.key.enc')
}

export function defaultStorageRoot(): string {
  return join(userDataDir(), 'storage')
}

/** Content-addressed target relative path: ab/cd/<sha>.enc */
export function shaToRelPath(sha256: string): string {
  const a = sha256.slice(0, 2)
  const b = sha256.slice(2, 4)
  return join(a, b, `${sha256}.enc`)
}

export function thumbRelPath(sha256: string): string {
  return join('thumbs', `${sha256}.webp`)
}

export function absoluteUnder(root: string, rel: string): string {
  const abs = resolve(root, rel)
  if (!abs.startsWith(resolve(root))) {
    throw new Error('Path traversal detected')
  }
  return abs
}