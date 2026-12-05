import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Card } from '../../components/ui/card'
import { withToken, toMsg } from '../../lib/ipc'
import { setLanguage } from '../../i18n'
import { useUiStore } from '../../store/ui.store'
import type { AppSettings, UserRecord } from '@shared/types'

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const { setTheme } = useUiStore()
  const [form, setForm] = useState<AppSettings | null>(null)

  const settingsQ = useQuery({
    queryKey: ['settings'],
    queryFn: () =>
      withToken<{ settings: AppSettings }>((tk) => window.vault.settings.get(tk) as Promise<{ settings: AppSettings }>)
  })

  const usersQ = useQuery({
    queryKey: ['users'],
    queryFn: () =>
      withToken<{ users: UserRecord[] }>((tk) => window.vault.auth.listUsers(tk) as Promise<{ users: UserRecord[] }>)
  })

  useEffect(() => {
    if (settingsQ.data) setForm(settingsQ.data.settings)
  }, [settingsQ.data])

  const save = useMutation({
    mutationFn: (patch: Partial<AppSettings>) =>
      withToken((tk) => window.vault.settings.update(tk, patch)),
    onSuccess: () => {
      toast.success(t('settings.saved'))
      void qc.invalidateQueries({ queryKey: ['settings'] })
    },
    onError: (e) => toast.error(toMsg(e))
  })

  if (!form) return null

  return (
    <div className="space-y-3 max-w-3xl">
      <h1 className="text-2xl font-bold">{t('settings.title')}</h1>

      <Card className="space-y-3">
        <div>
          <Label>{t('settings.language')}</Label>
          <div className="flex gap-2">
            <Button
              variant={i18n.language === 'ar' ? 'default' : 'secondary'}
              onClick={() => {
                setLanguage('ar')
                save.mutate({ uiLang: 'ar' })
              }}
            >
              العربية
            </Button>
            <Button
              variant={i18n.language === 'en' ? 'default' : 'secondary'}
              onClick={() => {
                setLanguage('en')
                save.mutate({ uiLang: 'en' })
              }}
            >
              English
            </Button>
          </div>
        </div>
        <div>
          <Label>{t('settings.theme')}</Label>
          <div className="flex gap-2">
            {(['dark', 'light'] as const).map((th) => (
              <Button
                key={th}
                variant={form.uiTheme === th ? 'default' : 'secondary'}
                onClick={() => {
                  setTheme(th)
                  save.mutate({ uiTheme: th })
                }}
              >
                {t(`settings.${th}`)}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-2">
        <div className="font-bold">{t('settings.storage')}</div>
        <Input value={form.storagePath} readOnly />
        <Button
          variant="secondary"
          onClick={async () => {
            try {
              const res = (await withToken((tk) => window.vault.settings.pickStorageDir(tk))) as { dir: string | null }
              if (res.dir) save.mutate({ storagePath: res.dir })
            } catch (e) {
              toast.error(toMsg(e))
            }
          }}
        >
          تغيير المجلد
        </Button>
      </Card>

      <Card className="space-y-2">
        <div className="font-bold">القيود</div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>{t('settings.maxSize')}</Label>
            <Input
              type="number"
              value={Math.round(form.maxFileSizeBytes / 1024 / 1024)}
              onChange={(e) => setForm({ ...form, maxFileSizeBytes: Number(e.target.value) * 1024 * 1024 })}
            />
          </div>
          <div>
            <Label>{t('settings.nearDup')}</Label>
            <Input
              type="number"
              value={form.nearDuplicateThreshold}
              onChange={(e) => setForm({ ...form, nearDuplicateThreshold: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>{t('settings.lockoutAttempts')}</Label>
            <Input
              type="number"
              value={form.authLockoutAttempts}
              onChange={(e) => setForm({ ...form, authLockoutAttempts: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>{t('settings.lockoutMinutes')}</Label>
            <Input
              type="number"
              value={form.authLockoutMinutes}
              onChange={(e) => setForm({ ...form, authLockoutMinutes: Number(e.target.value) })}
            />
          </div>
          <div>
            <Label>{t('settings.idleMinutes')}</Label>
            <Input
              type="number"
              value={form.authIdleLockMinutes}
              onChange={(e) => setForm({ ...form, authIdleLockMinutes: Number(e.target.value) })}
            />
          </div>
        </div>
        <Button onClick={() => save.mutate(form)}>{t('common.save')}</Button>
      </Card>

      <Card className="space-y-2">
        <div className="font-bold">{t('settings.users')}</div>
        {usersQ.data?.users.map((u) => (
          <div key={u.id} className="flex items-center justify-between border-b border-[hsl(var(--border))]/40 py-1 text-sm">
            <div>
              <div className="font-semibold">{u.displayName}</div>
              <div className="text-xs text-[hsl(var(--muted))]">{u.username} · {u.role}</div>
            </div>
            <div className="text-xs">{u.isActive ? '✔' : '✘'}</div>
          </div>
        ))}
      </Card>
    </div>
  )
}