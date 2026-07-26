import { cn } from '../../utils'
import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
}

const variantClasses: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary',
  secondary: 'bg-transparent text-primary border border-primary',
  danger: 'bg-error text-on-primary',
  ghost: 'bg-surface-pearl text-ink-muted-80',
}

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-pill px-[22px] py-[11px] text-[17px] font-normal leading-none tracking-[-0.374px] transition-transform active-scale cursor-pointer',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {loading && <LoadingDots />}
      {children}
    </button>
  )
}

function LoadingDots() {
  return (
    <span className="inline-flex gap-[3px]">
      <span className="w-[5px] h-[5px] rounded-full bg-current animate-pulse" />
      <span className="w-[5px] h-[5px] rounded-full bg-current animate-pulse [animation-delay:150ms]" />
      <span className="w-[5px] h-[5px] rounded-full bg-current animate-pulse [animation-delay:300ms]" />
    </span>
  )
}
