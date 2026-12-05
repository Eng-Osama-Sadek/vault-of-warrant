import * as React from 'react'
import * as TP from '@radix-ui/react-tooltip'
import { cn } from '../../lib/cn'

export const TooltipProvider = TP.Provider

export function Tooltip({ children, content }: { children: React.ReactNode; content: string }) {
  return (
    <TP.Root>
      <TP.Trigger asChild>{children}</TP.Trigger>
      <TP.Portal>
        <TP.Content
          sideOffset={6}
          className={cn(
            'z-50 rounded-lg bg-[hsl(var(--panel-2))] border border-[hsl(var(--border))] px-2 py-1 text-xs'
          )}
        >
          {content}
        </TP.Content>
      </TP.Portal>
    </TP.Root>
  )
}