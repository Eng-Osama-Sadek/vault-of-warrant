import * as React from 'react'
import { cn } from '../../lib/cn'

/* eslint-disable react/prop-types */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--panel-2))]/70 px-3 text-sm placeholder:text-[hsl(var(--muted))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/60',
        className
      )}
      {...props}
    />
  )
)
Input.displayName = 'Input'