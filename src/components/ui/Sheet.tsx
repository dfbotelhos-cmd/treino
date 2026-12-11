import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Full-screen panel (mobile-first modal). */
export function Sheet({ title, onClose, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-30 flex flex-col bg-zinc-950 pt-[env(safe-area-inset-top)]"
    >
      <header className="mx-auto flex w-full max-w-xl items-center gap-2 border-b border-zinc-800 px-2 py-1">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="h-12 w-12 rounded-xl text-2xl text-zinc-300 active:bg-zinc-800"
        >
          ✕
        </button>
        <h2 className="text-lg font-semibold">{title}</h2>
      </header>
      <div className="mx-auto w-full max-w-xl flex-1 overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  )
}
