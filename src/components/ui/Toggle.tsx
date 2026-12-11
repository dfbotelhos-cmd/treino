interface Props {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

/** Full-width row with a switch: the whole row is the 48 px touch target. */
export function Toggle({ label, hint, checked, onChange }: Props) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3">
      <span>
        <span className="block text-base">{label}</span>
        {hint && <span className="block text-sm text-zinc-400">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-7 w-7 shrink-0 accent-accent"
      />
    </label>
  )
}
