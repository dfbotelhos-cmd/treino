import type { Exercise, TemplateItem, WorkoutTemplate } from '../types/domain'

export interface TemplateErrors {
  name?: string
  timeLimit?: string
  items: Record<string, string[]>
}

export function validateItem(item: TemplateItem): string[] {
  const errors: string[] = []
  if (!item.why.trim()) errors.push('O "por quê" é obrigatório.')
  if (item.sets < 1) errors.push('Pelo menos 1 série.')
  if (item.repMin < 1) errors.push('Repetições mínimas devem ser 1 ou mais.')
  if (item.repMin > item.repMax) errors.push('Repetições mínimas maiores que as máximas.')
  if (item.rirMin > item.rirMax) errors.push('RIR mínimo maior que o máximo.')
  if (item.restSec < 0) errors.push('Descanso não pode ser negativo.')
  if (item.execSecondsPerSet < 1) errors.push('Tempo de execução deve ser positivo.')
  return errors
}

export function validateTemplate(t: WorkoutTemplate): TemplateErrors {
  const items: Record<string, string[]> = {}
  for (const item of t.items) {
    const e = validateItem(item)
    if (e.length) items[item.id] = e
  }
  return {
    ...(t.name.trim() ? {} : { name: 'Dê um nome para a ficha.' }),
    ...(t.timeLimitMin !== undefined && t.timeLimitMin < 1 ? { timeLimit: 'Limite deve ser positivo.' } : {}),
    items,
  }
}

export function hasErrors(e: TemplateErrors): boolean {
  return Boolean(e.name || e.timeLimit || Object.keys(e.items).length)
}

export function validateExercise(e: Exercise): string[] {
  const errors: string[] = []
  if (!e.name.trim()) errors.push('Dê um nome para o exercício.')
  if (e.defaultExecSecondsPerSet < 1) errors.push('Tempo de execução deve ser positivo.')
  if (e.secondaryMuscles.includes(e.primaryMuscle)) errors.push('O músculo principal não pode ser também secundário.')
  return errors
}
