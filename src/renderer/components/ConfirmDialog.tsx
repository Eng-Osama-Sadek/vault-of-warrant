import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Button } from './ui/button'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText,
  cancelText,
  variant = 'default',
  onConfirm,
  onOpenChange
}: {
  open: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'danger'
  onConfirm: () => void
  onOpenChange: (v: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
        <div className="flex gap-2 justify-end mt-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {cancelText ?? 'إلغاء'}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'default'}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmText ?? 'تأكيد'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}