import { useEffect, useState } from 'react'
import { Dialog, DialogContent } from '../../components/ui/dialog'
import { Button } from '../../components/ui/button'
import { ZoomIn, ZoomOut, RotateCw, X } from 'lucide-react'

export function Lightbox({
  src,
  open,
  onClose
}: {
  src: string | null
  open: boolean
  onClose: () => void
}) {
  const [scale, setScale] = useState(1)
  const [rotate, setRotate] = useState(0)

  useEffect(() => {
    if (open) {
      setScale(1)
      setRotate(0)
    }
  }, [open, src])

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl p-0 bg-black/80" hideClose>
        <div className="relative">
          <div className="flex gap-2 p-3 absolute top-0 left-0 z-10">
            <Button size="icon" variant="ghost" onClick={() => setScale((s) => Math.min(s + 0.25, 4))}>
              <ZoomIn size={18} />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => setScale((s) => Math.max(s - 0.25, 0.5))}>
              <ZoomOut size={18} />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => setRotate((r) => r + 90)}>
              <RotateCw size={18} />
            </Button>
          </div>
          <Button size="icon" variant="ghost" className="absolute top-3 right-3 z-10" onClick={onClose}>
            <X size={18} />
          </Button>
          <div className="h-[80vh] w-full grid place-items-center overflow-hidden">
            {src && (
              <img
                src={src}
                alt=""
                style={{ transform: `scale(${scale}) rotate(${rotate}deg)`, transition: 'transform 0.2s' }}
                className="max-h-full max-w-full object-contain select-none"
                draggable={false}
              />
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}