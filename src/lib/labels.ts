import type { Equipment, MuscleGroup } from '../types/domain'

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Peito',
  back: 'Costas',
  frontDelts: 'Ombro anterior',
  sideDelts: 'Ombro lateral',
  rearDelts: 'Ombro posterior',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebraço',
  quads: 'Quadríceps',
  hamstrings: 'Posterior de coxa',
  glutes: 'Glúteos',
  adductors: 'Adutores',
  calves: 'Panturrilha',
}

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  dumbbell: 'Halteres',
  barbell: 'Barra',
  plateLoaded: 'Anilhas (aparelho)',
  machine: 'Máquina',
  cable: 'Cabo / polia',
  bodyweight: 'Peso corporal',
}

export const WEEKDAY_LABELS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const
export const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const
