import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-accent text-zinc-950 font-semibold active:bg-accent-strong',
  secondary: 'bg-zinc-800 text-zinc-50 active:bg-zinc-700',
  danger: 'bg-danger/15 text-danger active:bg-danger/25',
  ghost: 'text-zinc-300 active:bg-zinc-800',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

/** Min 48 px touch target. */
export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl px-4 disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  )
}
