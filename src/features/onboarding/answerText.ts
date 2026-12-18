import { dayLabel, WEEK_ORDER, type Draft, type Question } from './questions'

const decimal = (n: number) => String(n).replace('.', ',')

/** The user's answer as a chat bubble ("57,5 kg", "Seg, Qua, Sex"). */
export function answerText(q: Question, d: Draft): string {
  switch (q.kind) {
    case 'number': {
      const value = q.field === 'targetKg' && d.goal === 'maintain' ? d.weightKg : d[q.field]
      return value === undefined ? '' : `${decimal(value)} ${q.unit}`
    }
    case 'choice':
      return q.options.find((o) => o.value === d[q.field])?.label ?? ''
    case 'days':
      return WEEK_ORDER.filter((day) => d.days?.includes(day)).map(dayLabel).join(', ')
  }
}
