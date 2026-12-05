import { z } from 'zod'
import { PASSWORD_MIN_LEN, ROLES } from '../constants'

export const usernameSchema = z
  .string()
  .min(3, 'اسم المستخدم 3 أحرف على الأقل')
  .max(64)
  .regex(/^[a-zA-Z0-9._-]+$/, 'اسم المستخدم يحتوي على حروف/أرقام فقط')

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LEN, `كلمة المرور ${PASSWORD_MIN_LEN} أحرف على الأقل`)
  .max(200)

export const setupAdminSchema = z.object({
  username: usernameSchema,
  displayName: z.string().min(1).max(120),
  password: passwordSchema
})

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema
})

export const createUserSchema = z.object({
  username: usernameSchema,
  displayName: z.string().min(1).max(120),
  password: passwordSchema,
  role: z.enum(ROLES)
})

export const setUserActiveSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean()
})

export const unlockSchema = z.object({ password: z.string().min(1) })