import type { ReactNode } from 'react'
import { APP_NAME } from '../../lib/brand'

/** Full-screen frame for the screens before the app (login, privacy, loading). */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <p className="text-sm font-semibold tracking-widest text-accent uppercase">{APP_NAME}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-2 text-zinc-400">{subtitle}</p>}
      <div className="mt-6 flex-1">{children}</div>
    </main>
  )
}

export function Splash({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-4 px-6 text-center" aria-busy={!onRetry}>
      <p className="text-sm font-semibold tracking-widest text-accent uppercase">{APP_NAME}</p>
      <p role={onRetry ? 'alert' : 'status'} className="text-zinc-300">
        {message ?? 'Abrindo…'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-12 rounded-xl bg-zinc-800 px-5 font-semibold">
          Tentar de novo
        </button>
      )}
    </main>
  )
}
