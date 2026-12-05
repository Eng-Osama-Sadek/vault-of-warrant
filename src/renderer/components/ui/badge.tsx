import { cn } from '../../lib/cn'

export function Badge({
  children,
  variant = 'default',
  className
}: {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info'
  className?: string
}) {
  const map: Record<string, string> = {
    default: 'bg-[hsl(var(--panel-2))] text-[hsl(var(--text))]',
    success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    warning: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    danger: 'bg-red-500/15 text-red-300 border border-red-500/30',
    info: 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        map[variant],
        className
      )}
    >
      {children}
    </span>
  )
}