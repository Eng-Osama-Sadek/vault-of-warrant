import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

export function EmptyState({
  title,
  hint,
  action
}: {
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="mb-4 rounded-full bg-[hsl(var(--panel-2))] p-4">
        <Inbox size={32} className="text-[hsl(var(--muted))]" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {hint && <p className="text-sm text-[hsl(var(--muted))] mt-1 max-w-md">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}