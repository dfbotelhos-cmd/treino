/** Fields needed to estimate how long a template takes. */
export interface TimedItem {
  sets: number
  execSecondsPerSet: number
  restSec: number
  supersetGroupId?: string
}

/**
 * Groups consecutive items with the same supersetGroupId into one block.
 * Items without a group are single-item blocks.
 */
export function groupIntoBlocks<T extends TimedItem>(items: readonly T[]): T[][] {
  const blocks: T[][] = []
  for (const item of items) {
    const last = blocks.at(-1)
    const lastGroup = last?.[0]?.supersetGroupId
    if (last && item.supersetGroupId && item.supersetGroupId === lastGroup) {
      last.push(item)
    } else {
      blocks.push([item])
    }
  }
  return blocks
}

/**
 * Seconds for one block.
 * - Single exercise: sets × (exec + rest), rest after the last set included (same convention as the plan doc).
 * - Superset: per round, the exec of every exercise that still has a set in that round,
 *   plus one rest (the rest of the block's last item).
 */
export function estimateBlockSeconds(block: readonly TimedItem[]): number {
  const lastItem = block.at(-1)
  if (!lastItem) return 0
  const rounds = Math.max(...block.map((i) => Math.max(0, i.sets)))
  let total = 0
  for (let round = 0; round < rounds; round++) {
    for (const item of block) {
      if (item.sets > round) total += item.execSecondsPerSet
    }
    total += lastItem.restSec
  }
  return total
}

export function estimateTemplateSeconds(items: readonly TimedItem[]): number {
  return groupIntoBlocks(items).reduce((sum, block) => sum + estimateBlockSeconds(block), 0)
}

const minutesFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** 4290 → "71,5 min" */
export function formatMinutes(seconds: number): string {
  return `${minutesFormat.format(Math.round((seconds / 60) * 10) / 10)} min`
}
