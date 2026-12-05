import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../../../components/ui/dialog'
import { Input } from '../../../components/ui/input'
import { Button } from '../../../components/ui/button'

export function OverrideReasonDialog({
  open,
  onOpenChange,
  onConfirm
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (reason: string) => void
}) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>{t('addCase.allowOverride')}</DialogTitle>
        <DialogDescription>{t('addCase.overrideReason')}</DialogDescription>
        <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex gap-2 justify-end mt-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={reason.trim().length < 10}
            onClick={() => {
              onConfirm(reason.trim())
              onOpenChange(false)
            }}
          >
            {t('common.confirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}