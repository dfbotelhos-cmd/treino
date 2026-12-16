import type { Exercise, MuscleGroup, TemplateItem } from '../../types/domain'
import { estimateTemplateSeconds } from '../time'

/* Fitting one generated session into the time range: trimming when too long, longer rests when short. */

export interface Slot {
  muscle: MuscleGroup
  priority: number
  exercise: Exercise
  sets: number
  rank: number
}

export interface Fitted {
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

/** Longest rests used to fill a session: 3 min on compounds (as the squat in the doc), 2:30 on isolations (as the preacher curl). */
const MAX_REST = { compound: 180, isolation: 150 }
const REST_STEP = 30

/**
 * Last way to use the time when the library has no more exercises (equipment or pain): rests 30 s longer,
 * from the first exercise down and round after round, up to MAX_REST, never past the end of the range.
 */
export function stretchRests(list: readonly Fitted[], lowSec: number, highSec: number): Fitted[] {
  let out = [...list]
  const seconds = (l: readonly Fitted[]) => estimateTemplateSeconds(l.map((f) => f.item))
  let changed = true
  while (changed && seconds(out) < lowSec) {
    changed = false
    for (let i = 0; i < out.length && seconds(out) < lowSec; i++) {
      const f = out[i]
      if (!f) continue
      const max = f.slot.exercise.isCompound ? MAX_REST.compound : MAX_REST.isolation
      if (f.item.restSec >= max) continue
      const restSec = Math.min(max, f.item.restSec + REST_STEP)
      const next = out.map((g, j) => (j === i ? { ...g, item: { ...g.item, restSec } } : g))
      if (seconds(next) > highSec) continue
      out = next
      changed = true
    }
  }
  return out
}
