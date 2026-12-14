import type { ReactNode } from 'react'

/** Toggle chip (48 px tall). "danger" chips turn red when selected: allergies and foods not eaten. */
export function Chip({
  selected,
  onClick,
  danger = false,
  children,
}: {
  selected: boolean
  onClick: () => void
  danger?: boolean
  children: ReactNode
}) {
  const on = danger ? 'bg-danger/20 text-danger ring-1 ring-danger font-semibold' : 'bg-accent/20 text-zinc-50 ring-1 ring-accent font-semibold'
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-12 rounded-xl px-3 text-left text-sm ${selected ? on : 'bg-zinc-800 text-zinc-200'}`}
    >
      {selected && danger && <span aria-hidden="true">⚠ </span>}
      {children}
    </button>
  )
}

export function ChipGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      {label && <p className="mb-1.5 text-sm text-zinc-400">{label}</p>}
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  )
}
