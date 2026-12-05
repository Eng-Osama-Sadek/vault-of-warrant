import { app, BrowserWindow } from 'electron'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { logger } from './util/logger'
import { installVaultProtocol } from './protocol'
import { applyGlobalHardening } from './hardening'
import { createMainWindow } from './window'
import { cryptoService } from './services/crypto.service'
import { openDatabase, closeDatabase } from './db'
import { registerAuthIpc } from './ipc/auth.ipc'
import { registerCasesIpc } from './ipc/cases.ipc'
import { registerFilesIpc } from './ipc/files.ipc'
import { registerDedupIpc } from './ipc/dedup.ipc'
import { registerBackupIpc } from './ipc/backup.ipc'
import { registerAuditIpc } from './ipc/audit.ipc'
import { registerExportIpc } from './ipc/export.ipc'
import { registerSettingsIpc } from './ipc/settings.ipc'
import { registerAppIpc } from './ipc/app.ipc'

let mainWin: BrowserWindow | null = null

function ensureMigrationsPresent(): void {
  if (app.isPackaged) return
  // Copy SQL migrations into out/main/db/migrations during development.
  try {
    const srcDir = join(app.getAppPath(), 'src', 'main', 'db', 'migrations')
    const dstDir = join(app.getAppPath(), 'out', 'main', 'db', 'migrations')
    if (!existsSync(srcDir)) return
    mkdirSync(dstDir, { recursive: true })
    for (const f of [
      '0001_init.sql',
      '0002_fts.sql',
      '0003_settings.sql'
    ]) {
      const s = join(srcDir, f)
      const d = join(dstDir, f)
      if (existsSync(s) && !existsSync(d)) copyFileSync(s, d)
    }
  } catch (e) {
    logger.warn('Migrations copy failed', { e: String(e) })
  }
}

export async function bootstrapApp(): Promise<void> {
  applyGlobalHardening()
  ensureMigrationsPresent()
  cryptoService.ensureMasterKey()
  openDatabase({ encryptionKey: cryptoService.deriveDbPassword() })
  installVaultProtocol()

  await registerAuthIpc()
  registerCasesIpc()
  registerFilesIpc()
  registerDedupIpc()
  registerBackupIpc()
  registerAuditIpc()
  registerExportIpc()
  registerSettingsIpc()
  registerAppIpc()

  mainWin = createMainWindow()
  mainWin.on('closed', () => {
    mainWin = null
  })
}

export function shutdownApp(): void {
  closeDatabase()
  logger.info('Shutting down')
}