import { Button } from '../../../components/ui/Button'
import { formatSavedMinutes } from '../../../lib/format'
import { suggestSavings } from '../../../lib/savings'
import type { Exercise, TemplateItem } from '../../../types/domain'

interface Props {
  items: TemplateItem[]
  exercises: ReadonlyMap<string, Exercise>
  onApply: (apply: (items: readonly TemplateItem[]) => TemplateItem[]) => void
}

export function SavingsPanel({ items, exercises, onApply }: Props) {
  const suggestions = suggestSavings(items, exercises)
  if (!suggestions.length) {
    return <p className="mb-4 text-zinc-400">Nenhuma economia automática encontrada para esta ficha.</p>
  }
  return (
    <section aria-label="Sugestões para economizar tempo" className="mb-4 rounded-2xl border border-warn/40 p-3">
      <h2 className="mb-2 font-semibold text-warn">Como economizar tempo</h2>
      <ul className="space-y-2">
        {suggestions.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-xl bg-zinc-900 p-3">
            <div className="flex-1">
              <p>{s.label}</p>
              <p className="text-sm font-semibold text-accent">−{formatSavedMinutes(s.savedSec)}</p>
            </div>
            <Button variant="primary" onClick={() => onApply(s.apply)}>
              Aplicar
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
