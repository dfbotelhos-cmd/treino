import type { Equipment, Exercise, MuscleGroup, TemplateItem, WeekDayPlan, WorkoutTemplate } from '../../types/domain'
import type { Experience, Injury } from '../../types/plan'
import { MUSCLE_LABELS } from '../labels'
import { estimateTemplateSeconds } from '../time'
import {
  chooseSplit,
  FILL_MARGIN_MIN,
  SESSION_MUSCLES,
  splitSets,
  weeklySetTarget,
  type PlannedSession,
  type SessionKind,
} from './split'
import { warnings, type Short } from './workoutWarnings'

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

/** To fill the time, volume grows 10% at a time, up to twice the sets for the experience. */
const SCALE_STEPS = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2]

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
  const ctx: SessionContext = {
    input,
    allowed: library.filter((e) => !e.archived && input.equipment.includes(e.equipment) && !blocked.has(e.id)),
    favorites: new Set(input.favoriteExerciseIds),
    frequency: muscleFrequency(split.sessions),
  }
  let used = new Map<string, number>()
  const missing = new Set<MuscleGroup>()
  const short: Short[] = []
  let cut = false

  const templates = split.sessions.map((session, order) => {
    const built = fillTime(session.kind, ctx, used)
    used = built.used
    built.missing.forEach((m) => missing.add(m))
    if (built.cut) cut = true
    if (built.short) short.push({ name: session.name, minutes: Math.round(built.seconds / 60), reason: built.short })
    const template: WorkoutTemplate = {
      id: session.id,
      name: session.name,
      order,
      timeLimitMin: input.minutesPerWorkout,
      items: built.list.map(({ item }, i) => ({ ...item, id: `${session.id}-${i + 1}` })),
    }
    return template
  })

  const byDay = new Map(days.map((day, i) => [day, templates[i]?.id ?? null]))
  const weekPlan = Array.from({ length: 7 }, (_, day) => ({ day, templateId: byDay.get(day) ?? null }))
  const weeklySets = countWeeklySets(templates, library)
  const notes = warnings({ input, missing, cut, short, weekly: weeklySets })
  return { splitLabel: split.label, splitWhy: split.why, templates, weekPlan, weeklySets, warnings: notes }
}

interface SessionContext {
  input: WorkoutInput
  allowed: readonly Exercise[]
  favorites: ReadonlySet<string>
  frequency: ReadonlyMap<MuscleGroup, number>
}

interface BuiltSession {
  list: Fitted[]
  seconds: number
  cut: boolean
  used: Map<string, number>
  missing: MuscleGroup[]
  /** Some muscle got fewer exercises than its sets asked for: the library has no more to offer. */
  lacking: boolean
  short?: Short['reason']
}

/**
 * The time chosen is a target, not only a limit: a session shorter than the limit minus 15 min first gets
 * 2 min of rest on the isolations of the bigger muscles (as in the training doc), then 10% more sets at a
 * time, until it reaches the window. Sessions that are too long are trimmed as before.
 */
export function fillTime(kind: SessionKind, ctx: SessionContext, used: ReadonlyMap<string, number>): BuiltSession {
  const limitSec = ctx.input.minutesPerWorkout * 60
  const lowSec = limitSec - FILL_MARGIN_MIN * 60
  const base = buildSession(kind, 1, false, ctx, used)
  if (base.seconds >= lowSec || base.cut) return base
  // Trims while filling come from overshooting a step, not from too little time: no "cut" note.
  let best = base
  let last = base
  let stalled = false
  for (const scale of SCALE_STEPS) {
    const next: BuiltSession = { ...buildSession(kind, scale, true, ctx, used), cut: false }
    if (next.seconds >= lowSec) return next
    stalled = next.seconds <= last.seconds
    last = next
    if (next.seconds > best.seconds) best = next
  }
  // Out of exercises only when the last step added nothing and some muscle had fewer than it asked for.
  return { ...best, short: last.lacking && stalled ? 'library' : 'volume' }
}

function buildSession(
  kind: SessionKind,
  scale: number,
  longRest: boolean,
  ctx: SessionContext,
  used: ReadonlyMap<string, number>,
): BuiltSession {
  const nextUsed = new Map(used)
  const missing: MuscleGroup[] = []
  const slots: Slot[] = []
  let lacking = false
  SESSION_MUSCLES[kind].forEach((muscle, priority) => {
    const target = (weeklySetTarget(muscle, ctx.input.experience) * scale) / (ctx.frequency.get(muscle) ?? 1)
    const setsPerExercise = splitSets(target)
    const picks = pickExercises(muscle, setsPerExercise.length, ctx.allowed, ctx.favorites, nextUsed)
    if (!picks.length) missing.push(muscle)
    if (picks.length < setsPerExercise.length) lacking = true
    picks.forEach((exercise, rank) => {
      nextUsed.set(exercise.id, (nextUsed.get(exercise.id) ?? 0) + 1)
      slots.push({ muscle, priority, exercise, sets: setsPerExercise[rank] ?? 3, rank })
    })
  })
  // Compounds first (more energy for the heavy lifts), then isolations; each group by muscle priority.
  slots.sort((a, b) => Number(b.exercise.isCompound) - Number(a.exercise.isCompound) || a.priority - b.priority || a.rank - b.rank)
  const fitted = fitTime(
    slots.map((s) => ({ slot: s, item: toItem(s, ctx.input, longRest) })),
    ctx.input.minutesPerWorkout * 60,
  )
  const seconds = estimateTemplateSeconds(fitted.list.map((f) => f.item))
  return { list: fitted.list, seconds, cut: fitted.cut, used: nextUsed, missing, lacking }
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

/** longRest: there is spare time, so the isolations of the bigger muscles rest 2 min, as in the training doc. */
function toItem(slot: Slot, input: WorkoutInput, longRest: boolean): Omit<TemplateItem, 'id'> {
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
    restSec: exercise.isCompound ? (heavyLower ? 180 : 120) : longRest && !HIGH_REPS.includes(muscle) ? 120 : 90,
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
