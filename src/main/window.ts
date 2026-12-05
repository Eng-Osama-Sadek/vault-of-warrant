import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { app } from 'electron'
import { logger } from './util/logger'

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    show: false,
    backgroundColor: '#0b0f14',
    title: 'خزنة الضبطية',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '..', 'preload', 'index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // preload uses Node; sandbox is disabled for preload APIs
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged,
      allowRunningInsecureContent: false
    }
  })

  win.once('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    logger.warn('Blocked window.open', { url })
    void shell
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (e) => e.preventDefault())

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void win.loadURL(devUrl)
  } else {
    void win.loadFile(join(app.getAppPath(), 'out', 'renderer', 'index.html'))
  }
  return win
}