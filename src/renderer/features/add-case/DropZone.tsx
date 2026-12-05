import { useRef, useState } from 'react'
import { UploadCloud } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { useTranslation } from 'react-i18next'

export function DropZone({
  onFiles,
  accept,
  multiple = true,
  label,
  kind = 'report_image'
}: {
  onFiles: (paths: string[]) => void
  accept?: string
  multiple?: boolean
  label?: string
  kind?: string
}) {
  const { t } = useTranslation()
  const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handlePick = () => inputRef.current?.click()

  const pickFromNative = async () => {
    // Use native dialog via IPC (returns absolute paths, robust on Windows)
    try {
      const res = (await window.vault.files.pickFiles(
        // token is injected at caller, we do best-effort here
        (await import('../../store/auth.store')).useAuthStore.getState().token ?? '',
        kind
      )) as { files: Array<{ path: string; name: string }> }
      if (res.files.length > 0) onFiles(res.files.map((f) => f.path))
    } catch {
      // fallback to input
      handlePick()
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        const paths: string[] = []
        for (const f of Array.from(e.dataTransfer.files)) {
          // @ts-expect-error - Electron exposes .path on File
          if (f.path) paths.push(f.path as string)
        }
        if (paths.length > 0) onFiles(paths)
      }}
      className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
        drag ? 'border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10' : 'border-[hsl(var(--border))]'
      }`}
    >
      <div className="mx-auto mb-2 w-10 h-10 grid place-items-center rounded-full bg-[hsl(var(--panel-2))]">
        <UploadCloud size={20} />
      </div>
      <div className="text-sm mb-2">{label ?? t('addCase.dropFiles')}</div>
      <Button type="button" variant="secondary" onClick={pickFromNative}>
        {t('common.upload')}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const paths: string[] = []
          for (const f of Array.from(e.target.files ?? [])) {
            // @ts-expect-error Electron .path
            if (f.path) paths.push(f.path as string)
          }
          if (paths.length > 0) onFiles(paths)
          e.target.value = ''
        }}
      />
    </div>
  )
}