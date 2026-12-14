import type { Equipment, Exercise, MuscleGroup, TemplateItem, WeekDayPlan, WorkoutTemplate } from '../../types/domain'
import type { Experience, Injury } from '../../types/plan'
import { MUSCLE_LABELS } from '../labels'
import { estimateTemplateSeconds } from '../time'
import { chooseSplit, MAJOR_MUSCLES, SESSION_MUSCLES, splitSets, weeklySetTarget, type PlannedSession } from './split'

/*
 * Builds the workout from the first questions, using only the exercise library (from the training doc).
 * Pure: same answers + same library = same plan.
 */

export interface WorkoutInput {
  days: number[]
  minutesPerWorkout: number
  experience: Experience
  equipment: Equipment[]
  injuries: Injury[]
  favoriteExerciseIds: string[]
  avoidExerciseIds: string[]
  loads: Record<string, number>
}

export interface WorkoutPlan {
  splitLabel: string
  splitWhy: string
  templates: WorkoutTemplate[]
  weekPlan: WeekDayPlan[]
  weeklySets: Partial<Record<MuscleGroup, number>>
  warnings: string[]
}

/** Exercises left out for each kind of pain: the ones that load that region the most. */
export const INJURY_BLOCKS: Record<Injury, string[]> = {
  shoulder: ['paralelas', 'desenvolvimento-halteres', 'supino-reto', 'triceps-frances'],
  elbow: ['triceps-testa', 'triceps-frances', 'rosca-scott'],
  wrist: ['rosca-inversa', 'rosca-direta-antebraco', 'rosca-direta'],
  lowerBack: ['agachamento-livre', 'stiff', 'remada-t'],
  knee: ['agachamento-livre', 'agachamento-hack', 'afundo-bulgaro'],
}

/** Big muscles get two compounds before an isolation (as in the doc: two presses, then a fly). */
const TWO_COMPOUNDS: MuscleGroup[] = ['chest', 'back', 'quads']
const LOWER: MuscleGroup[] = ['quads', 'hamstrings', 'glutes']
const HIGH_REPS: MuscleGroup[] = ['sideDelts', 'rearDelts', 'calves', 'forearms', 'adductors']

interface Slot {
  muscle: MuscleGroup
  priority: number
  exercise: Exercise
  sets: number
  rank: number
}

export function generateWorkout(input: WorkoutInput, library: readonly Exercise[]): WorkoutPlan {
  const days = [...new Set(input.days)].sort((a, b) => a - b)
  const split = chooseSplit(days.length)
  const blocked = new Set([...input.avoidExerciseIds, ...input.injuries.flatMap((i) => INJURY_BLOCKS[i])])
  const allowed = library.filter((e) => !e.archived && input.equipment.includes(e.equipment) && !blocked.has(e.id))
  const favorites = new Set(input.favoriteExerciseIds)
  const frequency = muscleFrequency(split.sessions)
  const used = new Map<string, number>()
  const missing = new Set<MuscleGroup>()
  let cut = false

  const templates = split.sessions.map((session, order) => {
    const slots: Slot[] = []
    SESSION_MUSCLES[session.kind].forEach((muscle, priority) => {
      const target = weeklySetTarget(muscle, input.experience) / (frequency.get(muscle) ?? 1)
      const setsPerExercise = splitSets(target)
      const picks = pickExercises(muscle, setsPerExercise.length, allowed, favorites, used)
      if (!picks.length) missing.add(muscle)
      picks.forEach((exercise, rank) => {
        used.set(exercise.id, (used.get(exercise.id) ?? 0) + 1)
        slots.push({ muscle, priority, exercise, sets: setsPerExercise[rank] ?? 3, rank })
      })
    })
    // Compounds first (more energy for the heavy lifts), then isolations; each group by muscle priority.
    slots.sort((a, b) => Number(b.exercise.isCompound) - Number(a.exercise.isCompound) || a.priority - b.priority || a.rank - b.rank)
    const fitted = fitTime(slots.map((s) => ({ slot: s, item: toItem(s, input) })), input.minutesPerWorkout * 60)
    if (fitted.cut) cut = true
    const template: WorkoutTemplate = {
      id: session.id,
      name: session.name,
      order,
      timeLimitMin: input.minutesPerWorkout,
      items: fitted.list.map(({ item }, i) => ({ ...item, id: `${session.id}-${i + 1}` })),
    }
    return template
  })

  const byDay = new Map(days.map((day, i) => [day, templates[i]?.id ?? null]))
  const weekPlan = Array.from({ length: 7 }, (_, day) => ({ day, templateId: byDay.get(day) ?? null }))
  const weeklySets = countWeeklySets(templates, library)
  return { splitLabel: split.label, splitWhy: split.why, templates, weekPlan, weeklySets, warnings: warnings(input, missing, cut, weeklySets) }
}

function muscleFrequency(sessions: readonly PlannedSession[]): Map<MuscleGroup, number> {
  const freq = new Map<MuscleGroup, number>()
  for (const s of sessions) for (const m of SESSION_MUSCLES[s.kind]) freq.set(m, (freq.get(m) ?? 0) + 1)
  return freq
}

/**
 * Exercises for one muscle in one session: favorites first, then the least used this week (variety
 * between A and B), then library order (the doc's order). Big muscles: compound, compound, isolation;
 * others: compound, isolation, isolation.
 */
export function pickExercises(
  muscle: MuscleGroup,
  count: number,
  allowed: readonly Exercise[],
  favorites: ReadonlySet<string>,
  used: ReadonlyMap<string, number>,
): Exercise[] {
  const candidates = allowed
    .map((e, index) => ({ e, index }))
    .filter(({ e }) => e.primaryMuscle === muscle)
    .sort(
      (a, b) =>
        Number(favorites.has(b.e.id)) - Number(favorites.has(a.e.id)) ||
        (used.get(a.e.id) ?? 0) - (used.get(b.e.id) ?? 0) ||
        a.index - b.index,
    )
    .map(({ e }) => e)
  const compounds = candidates.filter((e) => e.isCompound)
  const isolations = candidates.filter((e) => !e.isCompound)
  const pattern = TWO_COMPOUNDS.includes(muscle) ? [true, true, false] : [true, false, false]
  const picks: Exercise[] = []
  for (let i = 0; i < Math.min(count, candidates.length); i++) {
    const wantCompound = pattern[i] ?? i % 2 === 0
    const next = (wantCompound ? compounds : isolations).shift() ?? (wantCompound ? isolations : compounds).shift()
    if (next) picks.push(next)
  }
  // A favorite always makes it in.
  const favorite = candidates.find((e) => favorites.has(e.id))
  if (favorite && !picks.includes(favorite) && picks.length) picks[picks.length - 1] = favorite
  return picks
}

function toItem(slot: Slot, input: WorkoutInput): Omit<TemplateItem, 'id'> {
  const { exercise, muscle } = slot
  const heavyLower = exercise.isCompound && LOWER.includes(muscle) && exercise.equipment === 'barbell'
  const [repMin, repMax] = exercise.isCompound ? (heavyLower ? [6, 10] : [8, 12]) : HIGH_REPS.includes(muscle) ? [12, 15] : [10, 15]
  const novice = input.experience === 'none' || input.experience === 'beginner'
  const startKg = input.loads[exercise.id]
  return {
    exerciseId: exercise.id,
    sets: slot.sets,
    repMin,
    repMax,
    restSec: exercise.isCompound ? (heavyLower ? 180 : 120) : 90,
    rirMin: novice ? 2 : 1,
    rirMax: novice ? 3 : 2,
    lastSetToFailure: !exercise.isCompound && !novice,
    execSecondsPerSet: exercise.defaultExecSecondsPerSet,
    why: whyText(slot, input),
    notes: exercise.isUnilateral ? 'Repetições em cada lado.' : '',
    ...(startKg && startKg > 0 ? { startKg } : {}),
  }
}

function whyText(slot: Slot, input: WorkoutInput): string {
  const label = MUSCLE_LABELS[slot.muscle].toLowerCase()
  const base = slot.exercise.isCompound
    ? slot.rank === 0
      ? `Base de ${label}: composto, move mais carga e mais músculos; vem cedo, com energia.`
      : `Mais volume de ${label}, com outro ângulo.`
    : `Isolador: completa as séries de ${label} sem cansar o resto.`
  return input.favoriteExerciseIds.includes(slot.exercise.id) ? `${base} Você disse que gosta deste.` : base
}

interface Fitted {
  slot: Slot
  item: Omit<TemplateItem, 'id'>
}

/**
 * Trims the session until it fits the time: shorter rests on isolations, then 4 → 3 sets,
 * then drops the least important isolation, then 3 → 2 sets, then the last exercise.
 */
export function fitTime(list: Fitted[], limitSec: number): { list: Fitted[]; cut: boolean } {
  let out = [...list]
  let cut = false
  const seconds = () => estimateTemplateSeconds(out.map((f) => f.item))
  const lastIndex = (test: (f: Fitted) => boolean) => out.findLastIndex(test)
  while (seconds() > limitSec && out.length > 1) {
    const rest = lastIndex((f) => !f.slot.exercise.isCompound && f.item.restSec > 60)
    if (rest >= 0) {
      out = out.map((f, i) => (i === rest ? { ...f, item: { ...f.item, restSec: 60 } } : f))
      continue
    }
    cut = true
    const four = lastIndex((f) => f.item.sets > 3)
    const isolation = lastIndex((f) => !f.slot.exercise.isCompound)
    const three = lastIndex((f) => f.item.sets > 2)
    if (four >= 0) out = out.map((f, i) => (i === four ? { ...f, item: { ...f.item, sets: f.item.sets - 1 } } : f))
    else if (isolation >= 0) out = out.filter((_, i) => i !== isolation)
    else if (three >= 0) out = out.map((f, i) => (i === three ? { ...f, item: { ...f.item, sets: f.item.sets - 1 } } : f))
    else out = out.slice(0, -1)
  }
  return { list: out, cut }
}

export function countWeeklySets(templates: readonly WorkoutTemplate[], library: readonly Exercise[]) {
  const byId = new Map(library.map((e) => [e.id, e]))
  const sets: Partial<Record<MuscleGroup, number>> = {}
  for (const t of templates) {
    for (const item of t.items) {
      const muscle = byId.get(item.exerciseId)?.primaryMuscle
      if (muscle) sets[muscle] = (sets[muscle] ?? 0) + item.sets
    }
  }
  return sets
}

function warnings(input: WorkoutInput, missing: Set<MuscleGroup>, cut: boolean, weekly: Partial<Record<MuscleGroup, number>>) {
  const out: string[] = []
  if (input.injuries.length) {
    out.push(
      'Com dor ou lesão, fale com um médico ou fisioterapeuta antes de começar. Tirei os exercícios que mais forçam essa região; se outro doer, pare e troque.',
    )
  }
  if (missing.size) {
    const names = [...missing].map((m) => MUSCLE_LABELS[m].toLowerCase()).join(', ')
    out.push(`Sem exercício para ${names} com o equipamento e as restrições escolhidos. Dá para adicionar na biblioteca.`)
  }
  // A muscle "lost" sets when it ended more than 2 below its weekly target (rounding alone loses 1 or 2).
  const low = MAJOR_MUSCLES.filter((m) => !missing.has(m) && (weekly[m] ?? 0) < weeklySetTarget(m, input.experience) - 2)
  if (cut && low.length) {
    const names = low.map((m) => `${MUSCLE_LABELS[m].toLowerCase()} (${weekly[m] ?? 0} de ${weeklySetTarget(m, input.experience)})`).join(', ')
    out.push(`Para caber em ${input.minutesPerWorkout} min, ficaram menos séries por semana em ${names}. Se puder, aumente o tempo.`)
  } else if (cut) {
    out.push(`Para caber em ${input.minutesPerWorkout} min, alguns exercícios ficaram com menos séries ou saíram.`)
  }
  if (input.experience === 'none') {
    out.push('Nas 2 primeiras semanas, use cargas leves e foque em aprender o movimento. Na dúvida, peça ajuda a um professor da academia.')
  }
  return out
}
