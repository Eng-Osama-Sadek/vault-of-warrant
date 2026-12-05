import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))]/60 disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-l from-[hsl(var(--primary-2))] to-[hsl(var(--primary))] text-black hover:opacity-90 shadow-lg shadow-cyan-500/10',
        secondary:
          'bg-[hsl(var(--panel-2))] text-[hsl(var(--text))] hover:bg-[hsl(var(--panel))] border border-[hsl(var(--border))]',
        ghost:
          'bg-transparent text-[hsl(var(--text))] hover:bg-[hsl(var(--panel-2))]',
        danger:
          'bg-[hsl(var(--danger))] text-white hover:opacity-90',
        outline:
          'border border-[hsl(var(--border))] bg-transparent text-[hsl(var(--text))] hover:bg-[hsl(var(--panel-2))]'
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        icon: 'h-10 w-10'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'