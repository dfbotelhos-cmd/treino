import type { MuscleGroup } from '../../types/domain'
import type { Experience } from '../../types/plan'

/*
 * Weekly split and volume for a plan built from the first questions.
 * Each muscle about 2× a week, 10–20 sets a week (the more experience, the more sets); when the time
 * chosen has room, the sessions get more sets to fill it (see FILL_MARGIN_MIN).
 */

export type SessionKind = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs'

export interface PlannedSession {
  kind: SessionKind
  id: string
  name: string
}

export interface Split {
  label: string
  why: string
  sessions: PlannedSession[]
}

/** Muscles of each kind of session, most important first (also the order they are trained). */
export const SESSION_MUSCLES: Record<SessionKind, MuscleGroup[]> = {
  full: ['quads', 'chest', 'back', 'hamstrings', 'sideDelts', 'biceps', 'triceps', 'calves'],
  upper: ['chest', 'back', 'sideDelts', 'biceps', 'triceps', 'rearDelts'],
  lower: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors'],
  push: ['chest', 'frontDelts', 'sideDelts', 'triceps'],
  pull: ['back', 'rearDelts', 'biceps', 'forearms'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves'],
}

const KIND_NAMES: Record<SessionKind, string> = {
  full: 'Corpo todo',
  upper: 'Superior',
  lower: 'Inferior',
  push: 'Push',
  pull: 'Pull',
  legs: 'Pernas',
}

const SPLITS: Record<number, { label: string; why: string; kinds: SessionKind[] }> = {
  2: {
    label: 'Corpo todo',
    why: 'Com 2 dias, treinar o corpo todo em cada dia faz cada músculo trabalhar 2 vezes por semana.',
    kinds: ['full', 'full'],
  },
  3: {
    label: 'Corpo todo',
    why: 'Com 3 dias, treinar o corpo todo em cada dia faz cada músculo trabalhar 3 vezes por semana.',
    kinds: ['full', 'full', 'full'],
  },
  4: {
    label: 'Superior / Inferior',
    why: 'Com 4 dias, alternar superior e inferior faz cada músculo trabalhar 2 vezes por semana, com treinos mais curtos.',
    kinds: ['upper', 'lower', 'upper', 'lower'],
  },
  5: {
    label: 'Push / Pull / Pernas + Superior / Inferior',
    why: 'Com 5 dias, Push, Pull e Pernas mais um Superior e um Inferior dão 2 estímulos por semana a quase todo músculo.',
    kinds: ['push', 'pull', 'legs', 'upper', 'lower'],
  },
  6: {
    label: 'Push / Pull / Pernas (2×)',
    why: 'Com 6 dias, Push, Pull e Pernas duas vezes: cada músculo trabalha 2 vezes por semana, com bastante volume.',
    kinds: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
  },
}

/** A session should use the time chosen: from 15 min less up to the limit (up to 90 → 75–90 min). */
export const FILL_MARGIN_MIN = 15

export const MIN_DAYS = 2
export const MAX_DAYS = 6

/** Sessions of the week for a number of training days (2–6). Repeated kinds get A, B, C. */
export function chooseSplit(days: number): Split {
  const n = Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(days)))
  const def = SPLITS[n]
  if (!def) throw new Error(`No split for ${n} days`)
  const seen = new Map<SessionKind, number>()
  const sessions = def.kinds.map((kind) => {
    const index = seen.get(kind) ?? 0
    seen.set(kind, index + 1)
    const repeated = def.kinds.filter((k) => k === kind).length > 1
    const letter = String.fromCharCode(65 + index)
    return {
      kind,
      id: `plan-${kind}${repeated ? `-${letter.toLowerCase()}` : ''}`,
      name: repeated ? `${KIND_NAMES[kind]} ${letter}` : KIND_NAMES[kind],
    }
  })
  return { label: def.label, why: def.why, sessions }
}

/** Weekly sets for a big muscle, by experience. */
const BASE_SETS: Record<Experience, number> = { none: 10, beginner: 10, intermediate: 14, advanced: 18 }

/** Share of the base for each muscle: small muscles also work in the compound lifts of others. */
const MUSCLE_SHARE: Record<MuscleGroup, number> = {
  chest: 1,
  back: 1.2,
  quads: 1,
  hamstrings: 0.8,
  glutes: 0.5,
  sideDelts: 0.9,
  rearDelts: 0.5,
  frontDelts: 0.4,
  biceps: 0.7,
  triceps: 0.7,
  forearms: 0.4,
  calves: 0.7,
  adductors: 0.4,
}

/** Muscles whose weekly sets are worth a warning when time cuts them below 10. */
export const MAJOR_MUSCLES: MuscleGroup[] = ['chest', 'back', 'quads', 'hamstrings']

export function weeklySetTarget(muscle: MuscleGroup, experience: Experience): number {
  return Math.round(BASE_SETS[experience] * MUSCLE_SHARE[muscle])
}

/** 7 → [4, 3]; 9 → [3, 3, 3]: at most 4 sets per exercise, at least 2. */
export function splitSets(sets: number): number[] {
  const total = Math.max(2, Math.round(sets))
  const count = total <= 4 ? 1 : Math.ceil(total / 4)
  const base = Math.floor(total / count)
  return Array.from({ length: count }, (_, i) => base + (i < total % count ? 1 : 0))
}
