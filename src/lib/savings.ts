import type { Exercise, TemplateItem } from '../types/domain'
import { estimateTemplateSeconds } from './time'
import { formatRest } from './format'
import { makeSuperset, updateItem } from './templateOps'

export type SavingKind = 'isolationRest' | 'superset' | 'extraSet'

export interface SavingSuggestion {
  id: string
  kind: SavingKind
  label: string
  savedSec: number
  apply: (items: readonly TemplateItem[]) => TemplateItem[]
}

export const ISOLATION_REST_TARGET_SEC = 90
/** Sets above this count are "extra" (the plan doc's 4th set of lateral raises). */
export const BASE_SET_COUNT = 3
const MAX_SUPERSET_SUGGESTIONS = 3

function musclesOf(e: Exercise): Set<string> {
  return new Set([e.primaryMuscle, ...e.secondaryMuscles])
}

/** "Different muscles": neither primary muscle is trained (primary or secondary) by the other exercise. */
export function musclesCompete(a: Exercise, b: Exercise): boolean {
  return musclesOf(b).has(a.primaryMuscle) || musclesOf(a).has(b.primaryMuscle)
}

function withSaving(
  items: readonly TemplateItem[],
  base: number,
  s: Omit<SavingSuggestion, 'savedSec'>,
): SavingSuggestion {
  return { ...s, savedSec: base - estimateTemplateSeconds(s.apply(items)) }
}

/**
 * Ways to cut time, each with the seconds it saves (computed by re-estimating the template,
 * so supersets and edge cases are always counted the same way as the total).
 * Sorted by savings, biggest first. Only suggestions that save time are returned.
 */
export function suggestSavings(
  items: readonly TemplateItem[],
  exercises: ReadonlyMap<string, Exercise>,
): SavingSuggestion[] {
  const base = estimateTemplateSeconds(items)
  const name = (i: TemplateItem) => exercises.get(i.exerciseId)?.name ?? 'exercício'
  const suggestions: SavingSuggestion[] = []

  // 1. Isolation exercises down to 1min30 rest.
  for (const item of items) {
    const ex = exercises.get(item.exerciseId)
    if (!ex || ex.isCompound || item.supersetGroupId || item.restSec <= ISOLATION_REST_TARGET_SEC) continue
    suggestions.push(
      withSaving(items, base, {
        id: `rest-${item.id}`,
        kind: 'isolationRest',
        label: `Descanso de ${name(item)}: ${formatRest(item.restSec)} → ${formatRest(ISOLATION_REST_TARGET_SEC)}`,
        apply: (list) => updateItem(list, item.id, { restSec: ISOLATION_REST_TARGET_SEC }),
      }),
    )
  }

  // 2. Superset of two exercises that don't compete (never two heavy compounds together).
  const singles = items.filter((i) => !i.supersetGroupId)
  const pairs: { members: [string, string]; suggestion: SavingSuggestion }[] = []
  singles.forEach((a, ai) => {
    for (const b of singles.slice(ai + 1)) {
      const ea = exercises.get(a.exerciseId)
      const eb = exercises.get(b.exerciseId)
      if (!ea || !eb || (ea.isCompound && eb.isCompound) || musclesCompete(ea, eb)) continue
      pairs.push({
        members: [a.id, b.id],
        suggestion: withSaving(items, base, {
          id: `superset-${a.id}-${b.id}`,
          kind: 'superset',
          label: `Superset: ${name(a)} + ${name(b)}`,
          apply: (list) => makeSuperset(list, a.id, b.id, `ss-${a.id}-${b.id}`),
        }),
      })
    }
  })
  // Best pairs first; each exercise appears in at most one suggested pair (more variety to choose from).
  pairs.sort((x, y) => y.suggestion.savedSec - x.suggestion.savedSec)
  const used = new Set<string>()
  let pairCount = 0
  for (const { members, suggestion } of pairs) {
    if (pairCount >= MAX_SUPERSET_SUGGESTIONS) break
    if (members.some((id) => used.has(id))) continue
    members.forEach((id) => used.add(id))
    suggestions.push(suggestion)
    pairCount++
  }

  // 3. Remove the extra set (above 3).
  for (const item of items) {
    if (item.sets <= BASE_SET_COUNT) continue
    suggestions.push(
      withSaving(items, base, {
        id: `set-${item.id}`,
        kind: 'extraSet',
        label: `Tirar 1 série de ${name(item)} (${item.sets} → ${item.sets - 1})`,
        apply: (list) => updateItem(list, item.id, { sets: item.sets - 1 }),
      }),
    )
  }

  return suggestions.filter((s) => s.savedSec > 0).sort((x, y) => y.savedSec - x.savedSec)
}
