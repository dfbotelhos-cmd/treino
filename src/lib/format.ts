/** 90 → "1min30", 120 → "2 min", 45 → "45 s" */
export function formatRest(sec: number): string {
  const min = Math.floor(sec / 60)
  const rest = sec % 60
  if (min === 0) return `${rest} s`
  return rest === 0 ? `${min} min` : `${min}min${String(rest).padStart(2, '0')}`
}

export const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const
const WEEKDAY_SHORT_LOWER = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const

/** "11 dez" */
export function formatShortDate(date: Date): string {
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`
}

/** "sex, 11 dez" */
export function formatWeekdayDate(date: Date): string {
  return `${WEEKDAY_SHORT_LOWER[date.getDay()]}, ${formatShortDate(date)}`
}

/** "11/12" (axis ticks) */
export function formatDayMonth(date: Date): string {
  return `${date.getDate()}/${date.getMonth() + 1}`
}

/** plural(1, 'dia', 'dias') → "1 dia"; plural(3, …) → "3 dias". */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** 270 → "4,5 min" (always one decimal at most, pt-BR). */
export function formatSavedMinutes(sec: number): string {
  const value = Math.round((sec / 60) * 10) / 10
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} min`
}
