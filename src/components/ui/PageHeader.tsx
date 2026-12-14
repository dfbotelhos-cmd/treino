import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Page title. The "?" opens the help chat (hidden on the help page itself). */
export function PageHeader({ title, subtitle, help = true }: { title: string; subtitle?: ReactNode; help?: boolean }) {
  return (
    <header className="mb-4 flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-zinc-400">{subtitle}</p>}
      </div>
      {help && (
        <Link
          to="/ajuda"
          aria-label="Ajuda"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-xl font-bold text-zinc-200 active:bg-zinc-700"
        >
          ?
        </Link>
      )}
    </header>
  )
}
