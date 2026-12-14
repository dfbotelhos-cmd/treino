import type { Exercise } from '../../types/domain'
import { FOOD_BY_ID } from '../../lib/plan/foods'
import { dayLabel, WEEK_ORDER, type Draft, type Question } from './questions'

const decimal = (n: number) => String(n).replace('.', ',')

/** The user's answer as a chat bubble ("57,5 kg", "Seg, Qua, Sex", "Nenhuma"). */
export function answerText(q: Question, d: Draft, library: readonly Exercise[]): string {
  switch (q.kind) {
    case 'number': {
      const value = q.field === 'targetKg' && d.goal === 'maintain' ? d.weightKg : d[q.field]
      return value === undefined ? '' : `${decimal(value)} ${q.unit}`
    }
    case 'choice':
      return q.options.find((o) => o.value === d[q.field])?.label ?? ''
    case 'multi': {
      const values: readonly string[] = d[q.field] ?? []
      if (!values.length) return q.noneLabel ?? 'Nenhum'
      if (q.allLabel && values.length === q.options.length) return q.allLabel
      return q.options.filter((o) => values.includes(o.value)).map((o) => o.label).join(', ')
    }
    case 'days':
      return WEEK_ORDER.filter((day) => d.days?.includes(day)).map(dayLabel).join(', ')
    case 'exercises': {
      const ids = d[q.field] ?? []
      const names = ids.map((id) => library.find((e) => e.id === id)?.name).filter(Boolean)
      return names.length ? names.join(', ') : 'Nenhum em especial'
    }
    case 'loads': {
      const entries = Object.entries(d.loads ?? {})
      if (!entries.length) return 'Não sei agora'
      return entries.map(([id, kg]) => `${library.find((e) => e.id === id)?.name ?? id}: ${decimal(kg)} kg`).join(', ')
    }
    case 'foods': {
      const names = (d[q.field] ?? []).map((id) => FOOD_BY_ID.get(id)?.name).filter(Boolean)
      return names.length ? names.join(', ') : 'Nenhum'
    }
  }
}
