import { cn } from '../../lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[hsl(var(--panel-2))]/70',
        className
      )}
    />
  )
}