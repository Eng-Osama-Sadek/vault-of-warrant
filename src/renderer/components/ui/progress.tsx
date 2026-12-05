import { cn } from '../../lib/cn'

export function Progress({ value, className }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <div
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--panel-2))]',
        className
      )}
    >
      <div
        className="h-full bg-gradient-to-l from-[hsl(var(--primary-2))] to-[hsl(var(--primary))] transition-all"
        style={{ width: `${v}%` }}
      />
    </div>
  )
}