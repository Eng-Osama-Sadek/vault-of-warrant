import { IPC } from '@shared/ipc-channels'
import {
  setupAdminSchema,
  loginSchema,
  changePasswordSchema,
  createUserSchema,
  setUserActiveSchema,
  unlockSchema
} from '@shared/schemas/auth.schema'
import { z } from 'zod'
import { authService as auth } from '../services/auth.service'
import { registerHandler, wrapResult } from './register'

const tokenSchema = z.object({ token: z.string().min(1) })
const tokenPasswordSchema = z.object({ token: z.string().min(1), password: z.string().min(1) })

export async function registerAuthIpc(): Promise<void> {
  await auth.ensureDefaultAdmin()
  registerHandler(IPC.AUTH.BOOTSTRAP, null, async () => wrapResult({ needsSetup: await auth.needsSetup() }))

  registerHandler(IPC.AUTH.SETUP_ADMIN, setupAdminSchema, async (input) => {
    const res = await auth.setupAdmin(input)
    return wrapResult(res)
  })

  registerHandler(IPC.AUTH.LOGIN, loginSchema, async (input) => {
    const res = await auth.login(input)
    return wrapResult(res)
  })

  registerHandler(IPC.AUTH.LOGOUT, tokenSchema, async ({ token }) => {
    auth.logout(token)
    return wrapResult({ ok: true })
  })

  registerHandler(IPC.AUTH.ME, tokenSchema, async ({ token }) => wrapResult({ user: auth.me(token) }))

  registerHandler(IPC.AUTH.LOCK, tokenSchema, async ({ token }) => {
    auth.lock(token)
    return wrapResult({ ok: true })
  })

  registerHandler(IPC.AUTH.UNLOCK, tokenPasswordSchema, async ({ token, password }) => {
    await auth.unlock(token, password)
    return wrapResult({ ok: true })
  })

  registerHandler(
    IPC.AUTH.CHANGE_PASSWORD,
    z.object({ token: z.string().min(1), input: changePasswordSchema }),
    async ({ token, input }) => {
      await auth.changePassword(token, input)
      return wrapResult({ ok: true })
    }
  )

  registerHandler(IPC.AUTH.LIST_USERS, tokenSchema, async ({ token }) => wrapResult({ users: auth.listUsers(token) }))

  registerHandler(
    IPC.AUTH.CREATE_USER,
    z.object({ token: z.string().min(1), input: createUserSchema }),
    async ({ token, input }) => wrapResult({ user: await auth.createUser(token, input) })
  )

  registerHandler(
    IPC.AUTH.SET_USER_ACTIVE,
    z.object({ token: z.string().min(1), input: setUserActiveSchema }),
    async ({ token, input }) => {
      auth.setUserActive(token, input)
      return wrapResult({ ok: true })
    }
  )
}