import { app, BrowserWindow } from 'electron'
import { bootstrapApp, shutdownApp } from './app'
import { logger } from './util/logger'
import { registerVaultScheme } from './protocol'

app.setAppUserModelId('com.vault.warrant')
registerVaultScheme()

const firstInstance = app.requestSingleInstanceLock()
if (!firstInstance) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow()) {
      const win = mainWindow()
      if (win?.isMinimized()) win.restore()
      win?.focus()
    }
  })
}

function mainWindow(): BrowserWindow | null {
  return BrowserWindow.getAllWindows()[0] ?? null
}

app.whenReady().then(async () => {
  try {
    await bootstrapApp()
  } catch (e) {
    logger.error('Failed to bootstrap', { e: String(e) })
    app.exit(1)
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    void bootstrapApp()
  }
})

app.on('before-quit', () => {
  shutdownApp()
})