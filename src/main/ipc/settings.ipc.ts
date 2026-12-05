import { IPC } from '@shared/ipc-channels'
import { z } from 'zod'
import { dialog } from 'electron'
import { updateSettingsSchema, applyStorageDirSchema } from '@shared/schemas/settings.schema'
import { authService as auth } from '../services/auth.service'
import { SettingsService } from '../services/settings.service'
import { registerHandler, wrapResult } from './register'

const settings = new SettingsService()

export function registerSettingsIpc(): void {
  registerHandler(IPC.SETTINGS.GET, z.object({ token: z.string().min(1) }), async ({ token }) => {
    auth.authenticate(token)
    return wrapResult({ settings: settings.get() })
  })

  registerHandler(
    IPC.SETTINGS.UPDATE,
    z.object({ token: z.string().min(1), patch: updateSettingsSchema }),
    async ({ token, patch }) => {
      auth.requireRole(token, ['admin'])
      return wrapResult({ settings: settings.update(patch) })
    }
  )

  registerHandler(
    IPC.SETTINGS.PICK_STORAGE_DIR,
    z.object({ token: z.string().min(1) }),
    async ({ token }) => {
      auth.requireRole(token, ['admin'])
      const res = await dialog.showOpenDialog({
        title: 'اختر مجلد التخزين',
        properties: ['openDirectory', 'createDirectory']
      })
      if (res.canceled || res.filePaths.length === 0) return wrapResult({ dir: null })
      return wrapResult({ dir: res.filePaths[0] })
    }
  )

  registerHandler(
    IPC.SETTINGS.APPLY_STORAGE_DIR,
    z.object({ token: z.string().min(1), input: applyStorageDirSchema }),
    async ({ token, input }) => {
      auth.requireRole(token, ['admin'])
      // v1: we just switch the path, no auto-move (safer, documented)
      const updated = settings.update({ storagePath: input.newPath })
      return wrapResult({ settings: updated })
    }
  )
}