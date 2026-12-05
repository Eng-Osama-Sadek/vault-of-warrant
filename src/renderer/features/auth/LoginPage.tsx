import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuthStore } from '../../store/auth.store'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { toMsg } from '../../lib/ipc'
import type { UserRecord } from '@shared/types'

export function LoginPage() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const { needsSetup, setSession, setNeedsSetup, setLocked } = useAuthStore()
  const desktopAvailable = typeof window.vault !== 'undefined'
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!desktopAvailable) {
      toast.error(t('auth.desktopRequired'))
      return
    }
    setBusy(true)
    try {
      if (needsSetup) {
        const res = (await window.vault.auth.setupAdmin({
          username,
          displayName: displayName || username,
          password
        })) as { token: string; user: UserRecord }
        setSession(res.token, res.user)
        setNeedsSetup(false)
      } else {
        const res = (await window.vault.auth.login({ username, password })) as {
          token: string
          user: UserRecord
        }
        setSession(res.token, res.user)
        setLocked(false)
      }
      nav('/')
    } catch (err) {
      toast.error(toMsg(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <form onSubmit={submit} className="glass w-full max-w-md p-6">
        <div className="text-center mb-6">
          <div className="text-2xl font-bold gradient-text">{t('app.name')}</div>
          <div className="text-xs text-[hsl(var(--muted))]">{t('app.tagline')}</div>
        </div>
        {!desktopAvailable && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200"
          >
            {t('auth.desktopRequired')}
          </div>
        )}
        {needsSetup && (
          <div className="mb-4 rounded-xl border border-[hsl(var(--border))] p-3 text-xs text-[hsl(var(--muted))]">
            {t('auth.setupHint')}
          </div>
        )}
        <div className="space-y-3">
          <div>
            <Label>{t('auth.username')}</Label>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          {needsSetup && (
            <div>
              <Label>{t('auth.displayName')}</Label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
          )}
          <div>
            <Label>{t('auth.password')}</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>
        <Button type="submit" className="w-full mt-5" disabled={busy}>
          {needsSetup ? t('auth.setupBtn') : t('auth.loginBtn')}
        </Button>
      </form>
    </div>
  )
}