import type { AppDB } from '../db/db'
import type { TemplateItem, WeekDayPlan, WorkoutTemplate } from '../types/domain'
import { seedExercises } from '../db/seed/exercises'

/*
 * Sample fichas for tests, from docs/treino-hipertrofia-v1.md (new accounts start with none: people build their own).
 * Rest ranges in the doc ("2–3 min", "60–90 s", "45–60 s") use the upper value.
 * RIR 1–2 everywhere; isolation exercises may take the last set to failure (doc, "Regras gerais").
 */

interface ItemDef {
  ex: string
  sets: number
  reps: [number, number]
  rest: number
  why: string
  notes?: string
  superset?: string
}

function buildItems(templateId: string, defs: ItemDef[]): TemplateItem[] {
  return defs.map((d, index) => {
    const exercise = seedExercises.find((e) => e.id === d.ex)
    if (!exercise) throw new Error(`Seed: unknown exercise ${d.ex}`)
    return {
      id: `${templateId}-${index + 1}`,
      exerciseId: d.ex,
      sets: d.sets,
      repMin: d.reps[0],
      repMax: d.reps[1],
      restSec: d.rest,
      rirMin: 1,
      rirMax: 2,
      lastSetToFailure: !exercise.isCompound,
      execSecondsPerSet: exercise.defaultExecSecondsPerSet,
      why: d.why,
      notes: d.notes ?? '',
      ...(d.superset ? { supersetGroupId: d.superset } : {}),
    }
  })
}

const push = buildItems('push', [
  { ex: 'supino-inclinado-halteres', sets: 3, reps: [8, 12], rest: 120, why: 'Peitoral superior ("peito cheio"); primeiro, com mais energia.' },
  { ex: 'supino-reto', sets: 3, reps: [8, 12], rest: 120, why: 'Exercício de mais carga para o peitoral.' },
  { ex: 'crucifixo-maquina', sets: 3, reps: [10, 15], rest: 120, why: 'Tensão constante; máquina estável facilita progressão. Só um isolador de peito para não repetir trabalho.', notes: 'Alternar semanalmente com crossover baixo.' },
  { ex: 'desenvolvimento-halteres', sets: 3, reps: [8, 12], rest: 120, why: 'Deltoide anterior e força de empurrar.' },
  { ex: 'elevacao-lateral', sets: 4, reps: [12, 15], rest: 90, why: 'Deltoide lateral = ombros largos; série extra custa pouco tempo.' },
  { ex: 'triceps-frances', sets: 3, reps: [10, 12], rest: 120, why: 'Cabeça longa alongada, maior parte do tríceps.' },
  { ex: 'triceps-pulley', sets: 3, reps: [10, 15], rest: 120, why: 'Cabeças lateral/medial.' },
])

const pull = buildItems('pull', [
  { ex: 'puxada-alta', sets: 3, reps: [8, 12], rest: 120, why: 'Largura do dorsal.' },
  { ex: 'remada-t', sets: 3, reps: [8, 12], rest: 120, why: 'Espessura com carga alta.' },
  { ex: 'remada-baixa', sets: 3, reps: [10, 12], rest: 120, why: 'Trapézio médio/romboides.', notes: 'Folga se precisar: descanso de 1min30 (−1,5 min).' },
  { ex: 'pulldown-bracos-estendidos', sets: 3, reps: [10, 15], rest: 120, why: 'Isola o dorsal sem depender do bíceps.', notes: 'Folga se precisar: descanso de 1min30 (−1,5 min).' },
  { ex: 'rosca-45', sets: 3, reps: [8, 12], rest: 90, why: 'Bíceps em posição alongada.' },
  { ex: 'rosca-scott', sets: 3, reps: [8, 12], rest: 150, why: 'Bíceps com outro ângulo/estímulo.' },
  { ex: 'rosca-martelo', sets: 3, reps: [10, 12], rest: 120, why: 'Braquial e braquiorradial: braço mais grosso.' },
  { ex: 'crucifixo-invertido', sets: 3, reps: [12, 20], rest: 90, superset: 'pull-ss1', why: 'Deltoide posterior: visual do ombro e equilíbrio com o supino. Em superset com a rosca inversa: músculos diferentes, não competem.' },
  { ex: 'rosca-inversa', sets: 3, reps: [12, 15], rest: 90, superset: 'pull-ss1', why: 'Antebraço. O superset com o crucifixo invertido economiza ~6 min.' },
])

const legsA = buildItems('legs-a', [
  { ex: 'agachamento-livre', sets: 4, reps: [6, 10], rest: 180, why: 'Base para coxas grandes, muita massa muscular envolvida.', notes: 'Pode trocar por hack.' },
  { ex: 'leg-press-45', sets: 3, reps: [10, 12], rest: 120, why: 'Volume extra de quadríceps com menos exigência da lombar.' },
  { ex: 'afundo-bulgaro', sets: 3, reps: [8, 12], rest: 90, why: 'Unilateral: corrige assimetrias, glúteo + quadríceps.', notes: 'Repetições em cada perna.' },
  { ex: 'cadeira-extensora', sets: 3, reps: [12, 15], rest: 90, why: 'Único que isola bem o reto femoral.' },
  { ex: 'mesa-flexora', sets: 3, reps: [10, 12], rest: 90, why: 'Mantém posterior em dia.' },
  { ex: 'panturrilha-em-pe', sets: 4, reps: [10, 15], rest: 60, why: 'Gastrocnêmio.' },
])

const upperB = buildItems('upper-b', [
  { ex: 'puxada-alta-aberta', sets: 3, reps: [8, 12], rest: 120, why: '2º estímulo semanal de largura.' },
  { ex: 'supino-inclinado-maquina', sets: 3, reps: [8, 12], rest: 120, why: '2º estímulo de peito superior, estável para ir perto da falha.', notes: 'Pode trocar por Smith.' },
  { ex: 'remada-serrote', sets: 3, reps: [8, 12], rest: 90, why: 'Espessura, unilateral.', notes: 'Pode trocar por remada máquina.' },
  { ex: 'paralelas', sets: 3, reps: [8, 12], rest: 90, why: 'Peitoral inferior + tríceps.' },
  { ex: 'pullover-cabo', sets: 3, reps: [12, 15], rest: 60, why: 'Isola o dorsal sem depender do bíceps.' },
  { ex: 'rosca-inclinada-halteres', sets: 3, reps: [10, 12], rest: 90, superset: 'upper-b-ss1', why: 'Rosca inclinada alonga a cabeça longa do bíceps.' },
  { ex: 'triceps-testa', sets: 3, reps: [10, 12], rest: 90, superset: 'upper-b-ss1', why: 'Tríceps; o superset com a rosca inclinada economiza tempo.' },
])

const legsB = buildItems('legs-b', [
  { ex: 'stiff', sets: 4, reps: [6, 10], rest: 180, why: 'Posterior de coxa e glúteo com carga, no alongamento.' },
  { ex: 'hip-thrust', sets: 3, reps: [8, 12], rest: 120, why: 'Glúteo máximo com carga alta.' },
  { ex: 'leg-press-pes-altos', sets: 3, reps: [10, 12], rest: 120, why: 'Mantém volume de quadríceps no 2º dia.', notes: 'Pode trocar por hack.' },
  { ex: 'cadeira-flexora-sentada', sets: 3, reps: [10, 15], rest: 90, why: 'Sentado alonga mais o posterior, tende a gerar mais hipertrofia que deitado.' },
  { ex: 'cadeira-adutora', sets: 3, reps: [12, 15], rest: 60, why: 'Adutores dão volume à parte interna da coxa.' },
  { ex: 'panturrilha-sentada', sets: 4, reps: [12, 20], rest: 60, why: 'Sóleo.' },
  { ex: 'elevacao-lateral-cabo', sets: 3, reps: [12, 20], rest: 60, why: '2º estímulo semanal de ombro lateral.' },
])

export const sampleTemplates: WorkoutTemplate[] = [
  { id: 'push', name: 'Push', order: 0, items: push },
  { id: 'pull', name: 'Pull', order: 1, items: pull },
  { id: 'legs-a', name: 'Pernas A', order: 2, items: legsA },
  { id: 'legs-b', name: 'Pernas B', order: 3, items: legsB },
  { id: 'upper-b', name: 'Upper B', order: 4, items: upperB },
]

/** Mon Push, Tue Pull, Wed Pernas A, Thu Push, Fri Pull, Sat Pernas B, Sun rest. */
export const sampleWeekPlan: WeekDayPlan[] = [
  { day: 0, templateId: null },
  { day: 1, templateId: 'push' },
  { day: 2, templateId: 'pull' },
  { day: 3, templateId: 'legs-a' },
  { day: 4, templateId: 'push' },
  { day: 5, templateId: 'pull' },
  { day: 6, templateId: 'legs-b' },
]

/** Puts the sample fichas and week into a test database. */
export async function addSampleWorkout(db: AppDB): Promise<void> {
  await db.templates.bulkPut(sampleTemplates)
  await db.weekPlan.bulkPut(sampleWeekPlan)
}
