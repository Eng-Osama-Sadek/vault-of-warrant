import { app } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { authService as auth } from '../services/auth.service'
import { registerHandler, wrapResult } from './register'


export function registerAppIpc(): void {
  registerHandler(IPC.APP.VERSION, null, async () => wrapResult({ version: app.getVersion() }))
  registerHandler(
    IPC.APP.LOCK_NOW,
    z.object({ token: z.string().min(1) }),
    async ({ token }) => {
      auth.lock(token)
      return wrapResult({ ok: true })
    }
  )
}