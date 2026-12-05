import { useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { HashRouter } from 'react-router-dom'
import { TooltipProvider } from './components/ui/tooltip'
import { Toaster } from './components/Toaster'
import { CommandPalette } from './components/CommandPalette'
import { queryClient } from './lib/queryClient'
import { AppRoutes } from './router'
import { initTheme } from './store/ui.store'
import { useAuthBootstrap, useIdleLock } from './features/auth/useAuth'
import { useAuthStore } from './store/auth.store'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './components/ui/dialog'
import { Input } from './components/ui/input'
import { Button } from './components/ui/button'
import { useState } from 'react'
import { toast } from 'sonner'
import { toMsg } from './lib/ipc'

export function App() {
  useEffect(() => {
    initTheme()
  }, [])
  useAuthBootstrap()
  useIdleLock()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        import('./store/ui.store').then((m) => m.useUiStore.getState().setCommandOpen(true))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <HashRouter>
          <AppRoutes />
          <CommandPalette />
          <LockOverlay />
          <Toaster />
        </HashRouter>
      </TooltipProvider>
    </QueryClientProvider>
  )
}

function LockOverlay() {
  const { token, locked, setLocked } = useAuthStore()
  const [pwd, setPwd] = useState('')
  const [busy, setBusy] = useState(false)
  if (!token || !locked) return null
  const unlock = async () => {
    setBusy(true)
    try {
      await window.vault.auth.unlock(token, pwd)
      setLocked(false)
      setPwd('')
    } catch (e) {
      toast.error(toMsg(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open>
      <DialogContent hideClose className="max-w-sm">
        <DialogTitle>الجلسة مقفلة</DialogTitle>
        <DialogDescription>أدخل كلمة المرور للمتابعة</DialogDescription>
        <Input
          type="password"
          autoFocus
          value={pwd}
          onChange={(e) => setPwd(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && unlock()}
        />
        <Button className="mt-3 w-full" onClick={unlock} disabled={busy}>
          إلغاء القفل
        </Button>
      </DialogContent>
    </Dialog>
  )
}