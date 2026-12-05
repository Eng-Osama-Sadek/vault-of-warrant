import { Toaster as SonnerToaster } from 'sonner'

export function Toaster() {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-left"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: 'hsl(var(--panel))',
          color: 'hsl(var(--text))',
          border: '1px solid hsl(var(--border))'
        }
      }}
    />
  )
}