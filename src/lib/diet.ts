/*
 * Diet math and the "evitar" filter. Pure: the menu, the "evitar" list and the targets come in as arguments.
 */

import type { DietPlan } from '../types/plan'

/** A meal as the Dieta tab shows it (the doc's menu or a generated one). */
export interface MenuMeal {
  id: string
  time: string
  name: string
  description: string
  kcal: number
  proteinG: number
  why: string
}

/** The generated menu in the tab's shape: the portions joined with " + ". */
export function mealsFromPlan(plan: DietPlan): MenuMeal[] {
  return plan.meals.map((m) => ({
    id: m.id,
    time: m.time,
    name: m.name,
    description: m.items.map((i) => i.text).join(' + '),
    kcal: m.kcal,
    proteinG: m.proteinG,
    why: m.why,
  }))
}

export interface MealNumbers {
  id: string
  kcal: number
  proteinG: number
}

export interface DayTotals {
  kcal: number
  proteinG: number
  done: number
}

/** Calories and protein of the meals marked as done (unknown ids are ignored). */
export function dayTotals(meals: readonly MealNumbers[], doneIds: readonly string[]): DayTotals {
  const done = meals.filter((m) => doneIds.includes(m.id))
  return {
    kcal: done.reduce((s, m) => s + m.kcal, 0),
    proteinG: done.reduce((s, m) => s + m.proteinG, 0),
    done: done.length,
  }
}

/** Lowercase without accents, one char per char (so positions match the original text). */
function foldChars(text: string): string {
  return [...text].map((c) => c.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()[0] ?? c).join('')
}

export interface TextPart {
  text: string
  /** The avoid-list term this part matched, if any. */
  avoid?: string
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Splits a text into plain parts and parts that name a food from the avoid list
 * (accent/case-insensitive, whole words, plural "s"/"es" accepted: "morangos" → morango, "suco de laranja" → laranja).
 */
export function markAvoided(text: string, avoidFoods: readonly string[]): TextPart[] {
  const folded = foldChars(text)
  const terms = [...avoidFoods].sort((a, b) => b.length - a.length).map((t) => foldChars(t))
  if (!terms.length) return [{ text }]
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${terms.map(escapeRegExp).join('|')})(?:e?s)?(?![\\p{L}\\p{N}])`, 'gu')
  const parts: TextPart[] = []
  let last = 0
  for (const match of folded.matchAll(pattern)) {
    const start = match.index
    const end = start + match[0].length
    if (start > last) parts.push({ text: text.slice(last, start) })
    const term = avoidFoods.find((t) => foldChars(t) === match[1]) ?? match[1] ?? ''
    parts.push({ text: text.slice(start, end), avoid: term })
    last = end
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

/** Distinct avoid-list foods named in a text, in order of appearance. */
export function findAvoided(text: string, avoidFoods: readonly string[]): string[] {
  const found = markAvoided(text, avoidFoods)
    .map((p) => p.avoid)
    .filter((t): t is string => Boolean(t))
  return [...new Set(found)]
}

/** Foods whose label must be checked (some brands add vitamin C). */
export const CHECK_LABEL_FOODS = ['granola', 'whey', 'suco de caixinha', 'suco de caixa', 'bebida', 'isotonico', 'suplemento']

export function needsLabelCheck(text: string): boolean {
  const folded = foldChars(text)
  return CHECK_LABEL_FOODS.some((f) => folded.includes(f))
}

/** 0–1 share of a target, capped at 1 (for meters). */
export function share(value: number, target: number): number {
  if (target <= 0) return 0
  return Math.min(1, Math.max(0, value / target))
}
