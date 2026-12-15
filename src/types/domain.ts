import type { DietPlan, OnboardingAnswers } from './plan'

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'frontDelts',
  'sideDelts',
  'rearDelts',
  'biceps',
  'triceps',
  'forearms',
  'quads',
  'hamstrings',
  'glutes',
  'adductors',
  'calves',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export const EQUIPMENT = ['dumbbell', 'barbell', 'plateLoaded', 'machine', 'cable', 'bodyweight'] as const
export type Equipment = (typeof EQUIPMENT)[number]

export interface Exercise {
  id: string
  name: string
  primaryMuscle: MuscleGroup
  secondaryMuscles: MuscleGroup[]
  equipment: Equipment
  isCompound: boolean
  isUnilateral: boolean
  techniqueNotes: string
  defaultExecSecondsPerSet: number
  substituteIds: string[]
  /** Hidden from the library but kept because past sessions reference it. */
  archived?: boolean
}

export interface TemplateItem {
  id: string
  exerciseId: string
  sets: number
  repMin: number
  repMax: number
  /** In a superset, the rest of the group's LAST item is the rest after each round. */
  restSec: number
  rirMin: number
  rirMax: number
  lastSetToFailure: boolean
  execSecondsPerSet: number
  why: string
  notes: string
  /** Consecutive items sharing this id form a superset. */
  supersetGroupId?: string
  /** Load the person told in the first questions: the suggestion for the very first session. */
  startKg?: number
}

export interface WorkoutTemplate {
  id: string
  name: string
  order: number
  timeLimitMin?: number
  items: TemplateItem[]
}

/** day: 0 = Sunday … 6 = Saturday (same as Date.getDay()). */
export interface WeekDayPlan {
  day: number
  templateId: string | null
}

export interface SetLog {
  weightKg: number
  reps: number
  rir?: number
  doneAt: number
}

export interface SessionEntry {
  templateItemId: string
  exerciseId: string
  substitutedFromId?: string
  note: string
  /** One slot per planned set; null = not done yet. */
  sets: (SetLog | null)[]
}

export type SessionStatus = 'inProgress' | 'finished' | 'abandoned'

export interface Session {
  id: string
  templateId: string
  /** Copy of the template at start time, so later edits never rewrite history. */
  templateSnapshot: WorkoutTemplate
  startedAt: number
  finishedAt?: number
  status: SessionStatus
  isDeload: boolean
  entries: SessionEntry[]
  /** Denormalized for the multi-entry index (history per exercise). */
  exerciseIds: string[]
  position: { entryIndex: number; setIndex: number }
  restEndsAt?: number
  notes: string
}

export interface BodyWeight {
  /** YYYY-MM-DD */
  date: string
  kg: number
}

export interface DietLog {
  /** YYYY-MM-DD */
  date: string
  doneMealIds: string[]
}

export type LoadIncrements = Record<Equipment, number>

export interface Settings {
  id: 'app'
  loadIncrements: LoadIncrements
  deloadEveryWeeks: number
  soundEnabled: boolean
  vibrationEnabled: boolean
  dietTargets: { kcal: number; proteinG: number }
  heightCm: number
  bodyWeightGoal: { startDate: string; startKg: number; targetDate: string; targetKg: number }
  /** Monday (YYYY-MM-DD) of the week the last deload was applied, if any. */
  lastDeloadWeekStart?: string
  /** Value before the last "apply deload", so it can be cancelled. */
  previousDeloadWeekStart?: string
  /** Highlight color of the interface. */
  accent?: AccentName
  /** Menu built from the first questions. Absent = the menu from the diet doc. */
  dietPlan?: DietPlan
}

export const ACCENT_NAMES = ['lima', 'violeta', 'ciano', 'laranja'] as const
export type AccentName = (typeof ACCENT_NAMES)[number]

export interface MetaEntry {
  key: string
  value: string | number
}

/** The person behind the account (one record, id 'me'). Synced with the cloud. */
export interface Profile {
  id: 'me'
  /** When the privacy terms were accepted (ms), and which version of the text. */
  consentAt?: number
  consentVersion?: number
  /** First questions: answered (plan built) or skipped. Absent = not asked yet. */
  onboarding?: { status: 'done' | 'skipped'; at: number }
  answers?: OnboardingAnswers
  /** Tour of the tabs after the first questions: seen to the end or skipped. Absent = not shown yet. */
  tour?: { status: 'done' | 'skipped'; at: number }
  /** Builder version of the fichas from the first questions (or the one offered and declined). Absent = 1. */
  workoutVersion?: number
}

/** A local change waiting to go to the cloud. Written in the same transaction as the change itself. */
export interface OutboxEntry {
  seq?: number
  /** `${table}~${primary key}`: one key per record, for merging. */
  key: string
  table: string
  pk: string | number
  op: 'put' | 'delete'
  /** Client time of the change (ms): the newest change of a record wins. */
  at: number
}
