import type { DedupHit } from '@shared/types'

export function SideBySideCompare({ hit }: { hit: DedupHit }) {
  if (!hit.fileId) return null
  return (
    <div className="grid grid-cols-2 gap-2 rounded-xl border border-[hsl(var(--border))] p-2">
      <div>
        <div className="text-xs text-[hsl(var(--muted))] mb-1">سابق</div>
        <img src={`vault://thumb/${hit.sha256}`} alt="" className="w-full rounded-lg" />
      </div>
      <div>
        <div className="text-xs text-[hsl(var(--muted))] mb-1">جديد</div>
        <div className="w-full aspect-square rounded-lg border border-dashed border-[hsl(var(--border))] grid place-items-center text-xs text-[hsl(var(--muted))]">
          (معاينة الجديد في الخطوة التالية)
        </div>
      </div>
    </div>
  )
}