import { app, session, shell, type WebContents } from 'electron'
import { logger } from './util/logger'

export function applyGlobalHardening(): void {
  app.commandLine.appendSwitch('disable-features', 'NetworkService,Translate')
  app.commandLine.appendSwitch('no-pings')
  app.on('web-contents-created', (_e, contents: WebContents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }))
    contents.on('will-navigate', (event, url) => {
      const u = new URL(url)
      if (u.protocol !== 'vault:' && !url.startsWith('file://')) {
        event.preventDefault()
        logger.warn('Blocked navigation', { url })
      }
    })
    contents.on('will-attach-webview', (event) => {
      event.preventDefault()
      logger.warn('Blocked webview')
    })
  })
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => {
    logger.warn('Permission request denied', { permission })
    cb(false)
  })
  // Block ALL network requests except vault:// and internal schemes
  session.defaultSession.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url
    if (
      u.startsWith('vault://') ||
      u.startsWith('file://') ||
      u.startsWith('devtools://') ||
      u.startsWith('chrome-extension://') ||
      u.startsWith('ws://localhost') ||
      u.startsWith('http://localhost:5173')
    ) {
      return cb({ cancel: false })
    }
    logger.warn('Blocked network request', { url: u })
    return cb({ cancel: true })
  })
  // Never open external nav to shell
  void shell
}