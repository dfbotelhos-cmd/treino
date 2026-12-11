import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** Label · value (proportional figures) · optional hint. Use inside a <dl>. */
export function StatTile({ label, value, hint }: { label: string; value: string; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-zinc-900 p-3">
      <dt className="text-sm text-zinc-400">{label}</dt>
      <dd className="text-xl font-bold">{value}</dd>
      {hint && <dd className="text-xs text-zinc-400">{hint}</dd>}
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-zinc-300 active:text-zinc-50">
      ← {children}
    </Link>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-zinc-900 p-4 text-zinc-400">{children}</p>
}
