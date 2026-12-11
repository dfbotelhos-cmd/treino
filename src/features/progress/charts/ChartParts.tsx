export type KeyKind = 'line' | 'dot' | 'dashed'

export interface KeyItem {
  label: string
  color: string
  kind: KeyKind
}

/** Series key drawn like the mark (line, dot or dashed reference); the text keeps the text color. */
function Key({ color, kind }: Omit<KeyItem, 'label'>) {
  if (kind === 'dot') {
    return <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
  }
  return (
    <svg width="16" height="4" aria-hidden="true" className="shrink-0">
      <line
        x1="0"
        y1="2"
        x2="16"
        y2="2"
        stroke={color}
        strokeWidth={kind === 'dashed' ? 1.5 : 2}
        strokeDasharray={kind === 'dashed' ? '4 3' : undefined}
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ChartLegend({ items }: { items: KeyItem[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-300">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <Key color={item.color} kind={item.kind} />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

export interface TooltipRow extends KeyItem {
  value: string
}

/** Tooltip box: values lead (bold), series names follow, keyed with the series mark. */
export function TooltipBox({ active, title, rows }: { active?: boolean; title: string; rows: TooltipRow[] }) {
  if (!active) return null
  return (
    <div className="rounded-xl bg-zinc-800 px-3 py-2 text-sm shadow-lg ring-1 ring-zinc-700">
      <p className="mb-1 text-zinc-400">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="flex items-center gap-2">
          <Key color={row.color} kind={row.kind} />
          <strong className="tabular-nums text-zinc-50">{row.value}</strong>
          <span className="text-zinc-400">{row.label}</span>
        </p>
      ))}
    </div>
  )
}
