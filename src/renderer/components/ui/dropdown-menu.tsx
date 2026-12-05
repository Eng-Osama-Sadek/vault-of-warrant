import * as React from 'react'
import * as DM from '@radix-ui/react-dropdown-menu'
import { cn } from '../../lib/cn'

export const DropdownMenu = DM.Root
export const DropdownMenuTrigger = DM.Trigger

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DM.Content>,
  React.ComponentPropsWithoutRef<typeof DM.Content>
>(({ className, ...props }, ref) => (
  <DM.Portal>
    <DM.Content
      ref={ref}
      className={cn(
        'z-50 min-w-[10rem] rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel))] p-1 shadow-xl',
        className
      )}
      sideOffset={6}
      {...props}
    />
  </DM.Portal>
))
DropdownMenuContent.displayName = 'DropdownMenuContent'

export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DM.Item>,
  React.ComponentPropsWithoutRef<typeof DM.Item>
>(({ className, ...props }, ref) => (
  <DM.Item
    ref={ref}
    className={cn(
      'px-3 py-2 rounded-lg text-sm cursor-pointer outline-none data-[highlighted]:bg-[hsl(var(--panel-2))]',
      className
    )}
    {...props}
  />
))
DropdownMenuItem.displayName = 'DropdownMenuItem'

export const DropdownMenuSeparator = DM.Separator