import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'gm-focus inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-transparent text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-accent bg-accent text-accent-ink hover:bg-accent/90',
        secondary: 'border-line bg-surface text-ink hover:bg-line/40',
        outline: 'border-line bg-canvas text-ink hover:bg-surface',
        ghost: 'text-ink hover:bg-surface',
        destructive: 'border-danger bg-danger text-white hover:bg-danger/90 dark:text-zinc-950',
        link: 'h-auto border-transparent p-0 text-ink underline underline-offset-4 hover:text-ink-muted',
      },
      size: {
        default: 'h-9 px-3',
        sm: 'h-8 px-2.5 text-xs',
        lg: 'h-10 px-4',
        icon: 'size-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)
