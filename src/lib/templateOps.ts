import type { Exercise, TemplateItem } from '../types/domain'
import { groupIntoBlocks } from './time'
import { newId } from './ids'

/**
 * Keeps superset groups valid: a group id must cover 2+ consecutive items.
 * Orphans (group with one item) and non-contiguous repeats lose the group id.
 */
export function normalizeSupersets(items: readonly TemplateItem[]): TemplateItem[] {
  const blocks = groupIntoBlocks(items)
  const seen = new Set<string>()
  return blocks.flatMap((block) => {
    const group = block[0]?.supersetGroupId
    const valid = group !== undefined && block.length >= 2 && !seen.has(group)
    if (group) seen.add(group)
    return block.map((item) => (valid ? item : withoutGroup(item)))
  })
}

function withoutGroup(item: TemplateItem): TemplateItem {
  if (item.supersetGroupId === undefined) return item
  const copy = { ...item }
  delete copy.supersetGroupId
  return copy
}

/** Moves the block (single item or whole superset) containing itemId one block up (-1) or down (+1). */
export function moveBlock(items: readonly TemplateItem[], itemId: string, direction: -1 | 1): TemplateItem[] {
  const blocks = groupIntoBlocks(items)
  const index = blocks.findIndex((b) => b.some((i) => i.id === itemId))
  const target = index + direction
  if (index < 0 || target < 0 || target >= blocks.length) return [...items]
  const next = [...blocks]
  const a = next[index]
  const b = next[target]
  if (!a || !b) return [...items]
  next[index] = b
  next[target] = a
  return next.flat()
}

/** Swaps the order of the two exercises inside a superset. */
export function swapInsideSuperset(items: readonly TemplateItem[], groupId: string): TemplateItem[] {
  const first = items.findIndex((i) => i.supersetGroupId === groupId)
  const a = items[first]
  const b = items[first + 1]
  if (!a || !b || b.supersetGroupId !== groupId) return [...items]
  const next = [...items]
  // The round rest lives on the last item, so it moves with the position.
  next[first] = { ...b, restSec: a.restSec }
  next[first + 1] = { ...a, restSec: b.restSec }
  return next
}

/**
 * Pairs A and B in a superset: B moves right after A.
 * Rest after the pair = the shorter of the two rests (same choice as the Pull in the plan doc:
 * each muscle already rests while the other one works).
 */
export function makeSuperset(
  items: readonly TemplateItem[],
  aId: string,
  bId: string,
  groupId: string = newId(),
): TemplateItem[] {
  const a = items.find((i) => i.id === aId)
  const b = items.find((i) => i.id === bId)
  if (!a || !b || a.id === b.id || a.supersetGroupId || b.supersetGroupId) return [...items]
  const pairRest = Math.min(a.restSec, b.restSec)
  const without = items.filter((i) => i.id !== bId)
  const aIndex = without.findIndex((i) => i.id === aId)
  const next = [...without]
  next.splice(aIndex, 1, { ...a, supersetGroupId: groupId }, { ...b, supersetGroupId: groupId, restSec: pairRest })
  return next
}

export function unmakeSuperset(items: readonly TemplateItem[], groupId: string): TemplateItem[] {
  return items.map((i) => (i.supersetGroupId === groupId ? withoutGroup(i) : i))
}

export function updateItem(
  items: readonly TemplateItem[],
  itemId: string,
  patch: Partial<Omit<TemplateItem, 'id'>>,
): TemplateItem[] {
  return items.map((i) => (i.id === itemId ? { ...i, ...patch } : i))
}

export function removeItem(items: readonly TemplateItem[], itemId: string): TemplateItem[] {
  return normalizeSupersets(items.filter((i) => i.id !== itemId))
}

/**
 * Tapping an exercise in the list: puts it in the ficha with a usual start, or takes it out when it is
 * already there, so the same exercise never goes in twice by mistake.
 */
export function toggleExercise(items: readonly TemplateItem[], exercise: Exercise): TemplateItem[] {
  const last = items.findLast((i) => i.exerciseId === exercise.id)
  return last ? removeItem(items, last.id) : [...items, newItemFor(exercise)]
}

/**
 * Starting values when adding an exercise to a template.
 * Compound 3×8–12 with 2 min; isolation 3×10–15 with 1min30 (the most common ranges in the plan doc).
 */
/** A new exercise in a ficha with a usual start (compound 3×8–12, 2 min; isolation 3×10–15, 90 s): the person changes it. */
export function newItemFor(exercise: Exercise, why = ''): TemplateItem {
  return {
    id: newId(),
    exerciseId: exercise.id,
    sets: 3,
    repMin: exercise.isCompound ? 8 : 10,
    repMax: exercise.isCompound ? 12 : 15,
    restSec: exercise.isCompound ? 120 : 90,
    rirMin: 1,
    rirMax: 2,
    lastSetToFailure: !exercise.isCompound,
    execSecondsPerSet: exercise.defaultExecSecondsPerSet,
    why,
    notes: '',
  }
}
