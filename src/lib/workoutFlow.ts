import type { Session, TemplateItem } from '../types/domain'
import { groupIntoBlocks } from './time'

/** One set to perform, in gym order, and the rest that follows it. */
export interface Step {
  entryIndex: number
  setIndex: number
  restAfterSec: number
}

/**
 * Execution order of a template.
 * - Single exercise: all its sets, rest after each.
 * - Superset: A1, B1, rest, A2, B2, rest… (no rest between the two; the block's last item rest after the round).
 * The very last set of the workout has no rest.
 */
export function buildSteps(items: readonly TemplateItem[]): Step[] {
  const steps: Step[] = []
  let offset = 0
  for (const block of groupIntoBlocks(items)) {
    const roundRest = block.at(-1)?.restSec ?? 0
    const rounds = Math.max(0, ...block.map((i) => i.sets))
    for (let round = 0; round < rounds; round++) {
      const inRound = block.map((item, i) => ({ item, entryIndex: offset + i })).filter(({ item }) => item.sets > round)
      inRound.forEach(({ entryIndex }, i) => {
        const lastInRound = i === inRound.length - 1
        steps.push({ entryIndex, setIndex: round, restAfterSec: lastInRound ? roundRest : 0 })
      })
    }
    offset += block.length
  }
  const last = steps.at(-1)
  if (last) last.restAfterSec = 0
  return steps
}

export function isStepDone(session: Session, step: Step): boolean {
  return Boolean(session.entries[step.entryIndex]?.sets[step.setIndex])
}

export function stepIndexOf(steps: readonly Step[], entryIndex: number, setIndex: number): number {
  return steps.findIndex((s) => s.entryIndex === entryIndex && s.setIndex === setIndex)
}

/** Next step not done yet after `fromIndex`, wrapping to the start (skipped sets). -1 = all done. */
export function nextUndoneStepIndex(steps: readonly Step[], session: Session, fromIndex: number): number {
  for (let k = 1; k <= steps.length; k++) {
    const i = (fromIndex + k) % steps.length
    const step = steps[i]
    if (step && !isStepDone(session, step)) return i
  }
  return -1
}

export function progress(session: Session): { done: number; total: number } {
  let done = 0
  let total = 0
  for (const entry of session.entries) {
    total += entry.sets.length
    done += entry.sets.filter(Boolean).length
  }
  return { done, total }
}
