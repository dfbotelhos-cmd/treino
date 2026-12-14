import type { Allergen, DietPlan, PlannedMeal, TrainingTime } from '../../types/plan'
import { ALLERGEN_LABELS, ALLERGEN_TERMS, FOOD_BY_ID, foodAllowed, foodTerm, macrosOf, portionText, type Food, type FoodRules } from './foods'
import { FIXED_GRAMS, mealSlots, mealWhy, ROLES, slotName, type Role, type Slot } from './meals'

/*
 * Builds the day's menu from the targets: picks allowed foods for each meal and sizes the portions
 * to hit calories and protein. Allergens and foods the person does not eat never enter.
 */

export interface MenuInput {
  kcal: number
  proteinG: number
  mealsPerDay: number
  trainingTime: TrainingTime
  rules: FoodRules
  likedFoodIds: string[]
  minor: boolean
  now: number
}

interface Entry {
  role: Role
  food: Food
  grams: number
  scale?: 'protein' | 'kcal'
}

interface Work {
  slot: Slot
  entries: Entry[]
}

const snap = (food: Food, grams: number) => Math.min(food.max, Math.max(food.min, Math.round(grams / food.step) * food.step))

function sum(entries: readonly Entry[]) {
  const t = { kcal: 0, protein: 0, fat: 0, carbs: 0 }
  for (const e of entries) {
    const m = macrosOf(e.food, e.grams)
    t.kcal += m.kcal
    t.protein += m.protein
    t.fat += m.fat
    t.carbs += m.carbs
  }
  return t
}

/** Allowed foods for a role, liked first; the n-th meal of a kind takes the n-th option (variety). */
function choose(options: readonly string[], rules: FoodRules, liked: readonly string[], index: number): Food[] | null {
  const allowed = options
    .map((o) => o.split('+').map((id) => FOOD_BY_ID.get(id)))
    .filter((foods): foods is Food[] => foods.every((f) => f && foodAllowed(f, rules)))
    .sort((a, b) => Number(b.some((f) => liked.includes(f.id))) - Number(a.some((f) => liked.includes(f.id))))
  if (!allowed.length) return null
  return allowed[index % allowed.length] ?? null
}

function buildMeal(slot: Slot, index: number, input: MenuInput): Work {
  const entries: Entry[] = []
  const vegan = input.rules.style === 'vegan'
  for (const def of ROLES[slot.kind]) {
    if (def.role === 'sweet' && vegan) continue
    const foods = choose(def.options, input.rules, input.likedFoodIds, index)
    if (!foods) continue
    for (const food of foods) {
      const grams = FIXED_GRAMS[def.role] ?? food.min
      // Nuts are mostly fat: a small fixed handful, never scaled up to chase protein.
      const scale = food.group === 'nuts' ? undefined : def.scale
      entries.push({ role: def.role, food, grams: food.group === 'nuts' ? 20 : grams, ...(scale ? { scale } : {}) })
    }
  }
  // No meat, fish or egg allowed at a main meal: the beans become the protein.
  const legume = entries.find((e) => e.role === 'legume')
  if (legume && !entries.some((e) => e.scale === 'protein')) legume.scale = 'protein'

  const kcal = input.kcal * slot.share
  const protein = input.proteinG * slot.share
  const prot = entries.find((e) => e.scale === 'protein')
  const carb = entries.find((e) => e.scale === 'kcal')
  for (let i = 0; i < 3; i++) {
    if (prot) {
      const others = sum(entries.filter((e) => e !== prot)).protein
      prot.grams = snap(prot.food, ((protein - others) / Math.max(prot.food.protein, 0.1)) * 100)
    }
    if (carb) {
      const others = sum(entries.filter((e) => e !== carb)).kcal
      carb.grams = snap(carb.food, ((kcal - others) / carb.food.kcal) * 100)
    }
  }
  return { slot, entries }
}

/** One step up or down on the scaled portion with the most room; false when nothing can move. */
function nudge(work: Work[], scale: 'protein' | 'kcal', dir: 1 | -1): boolean {
  let best: Entry | null = null
  let bestRoom = 0
  for (const w of work) {
    for (const e of w.entries) {
      if (e.scale !== scale) continue
      // Lunch and dinner take the changes first: one more step there looks normal on a plate.
      const weight = w.slot.kind === 'main' ? 1.5 : 1
      const room = (weight * (dir > 0 ? e.food.max - e.grams : e.grams - e.food.min)) / e.food.max
      if (room > bestRoom && e.grams + dir * e.food.step >= e.food.min && e.grams + dir * e.food.step <= e.food.max) {
        best = e
        bestRoom = room
      }
    }
  }
  if (!best) return false
  best.grams += dir * best.food.step
  return true
}

/**
 * When the day is over the calories even with the smallest carb portions (low targets): less protein
 * if there is extra, then no fruit after lunch/dinner, no honey, half the olive oil, less beans.
 */
function trim(work: Work[], proteinExtra: boolean): boolean {
  const entries = work.flatMap((w) => w.entries.map((e) => ({ w, e })))
  if (proteinExtra && nudge(work, 'protein', -1)) return true
  const drop = entries.findLast(({ w, e }) => (w.slot.kind === 'main' && e.role === 'fruit') || e.role === 'sweet')
  if (drop) {
    drop.w.entries = drop.w.entries.filter((e) => e !== drop.e)
    return true
  }
  const shrink = entries.find(({ e }) => (e.role === 'fat' || e.role === 'legume') && !e.scale && e.grams > e.food.min)
  if (shrink) {
    shrink.e.grams = shrink.e.role === 'fat' ? shrink.e.food.min : Math.max(shrink.e.food.min, shrink.e.grams - 20)
    return true
  }
  return false
}

/** Small corrections so the day lands within ~4% of the calories and reaches the protein. */
function balance(work: Work[], input: MenuInput): void {
  const all = () => sum(work.flatMap((w) => w.entries))
  for (let i = 0; i < 150; i++) {
    const t = all()
    if (t.protein < input.proteinG * 0.95 && nudge(work, 'protein', 1)) continue
    // Well above the target (minimum portions add up): smaller protein portions, carbs fill the calories.
    if (t.protein > input.proteinG * 1.15 && nudge(work, 'protein', -1)) continue
    const diff = input.kcal - t.kcal
    if (Math.abs(diff) <= input.kcal * 0.04) break
    if (diff > 0 ? !nudge(work, 'kcal', 1) : !nudge(work, 'kcal', -1) && !trim(work, t.protein > input.proteinG * 1.05)) break
  }
}

function toMeal(w: Work): PlannedMeal {
  const t = sum(w.entries)
  const names: Partial<Record<Role, string>> = {}
  for (const e of w.entries) names[e.role] ??= e.food.name
  const dairySupper = w.slot.kind === 'supper' && w.entries.some((e) => e.role === 'protein' && e.food.animal === 'dairy')
  return {
    id: w.slot.id,
    time: w.slot.time,
    name: slotName(w.slot),
    items: w.entries.map((e) => ({ foodId: e.food.id, grams: e.grams, text: portionText(e.food, e.grams) })),
    kcal: Math.round(t.kcal / 5) * 5,
    proteinG: Math.round(t.protein),
    carbsG: Math.round(t.carbs),
    fatG: Math.round(t.fat),
    why: mealWhy(w.slot, names, dairySupper),
  }
}

/** Same protein (meats, eggs…) or same calories (rice, potato…) in other allowed foods. */
function swapRows(work: readonly Work[], input: MenuInput): string[][] {
  const rows: string[][] = []
  const seen = new Set<string>()
  for (const w of work) {
    for (const e of w.entries) {
      if (!e.scale || seen.has(e.food.id) || w.slot.kind !== 'main') continue
      seen.add(e.food.id)
      const options = ROLES.main.find((r) => r.role === e.role)?.options ?? []
      const key = e.scale === 'protein' ? 'protein' : 'kcal'
      const amount = macrosOf(e.food, e.grams)[key]
      // Only real equivalents: an amount outside the food's portion limits is left out.
      const alternatives = options
        .map((id) => FOOD_BY_ID.get(id))
        .filter((f): f is Food => Boolean(f && f.id !== e.food.id && foodAllowed(f, input.rules) && f[key] > 0))
        .map((f) => ({ f, grams: (amount / f[key]) * 100 }))
        .filter(({ f, grams }) => grams >= f.min - f.step / 2 && grams <= f.max + f.step / 2)
        .slice(0, 3)
        .map(({ f, grams }) => portionText(f, snap(f, grams)))
      if (alternatives.length) rows.push([portionText(e.food, e.grams), ...alternatives])
    }
  }
  return rows.slice(0, 4)
}

export function avoidTermsFor(allergies: readonly Allergen[], dislikedFoodIds: readonly string[]): string[] {
  const disliked = dislikedFoodIds.map((id) => FOOD_BY_ID.get(id)).filter((f) => f !== undefined).map(foodTerm)
  return [...new Set([...allergies.flatMap((a) => ALLERGEN_TERMS[a]), ...disliked])]
}

export function buildMenu(input: MenuInput, fatG: number, carbsG: number): DietPlan {
  const counts = new Map<string, number>()
  const work = mealSlots(input.mealsPerDay, input.trainingTime).map((slot) => {
    const index = counts.get(slot.kind) ?? 0
    counts.set(slot.kind, index + 1)
    return buildMeal(slot, index, input)
  })
  balance(work, input)
  const meals = work.map(toMeal)
  const protein = meals.reduce((s, m) => s + m.proteinG, 0)
  const kcal = meals.reduce((s, m) => s + m.kcal, 0)

  const notes: string[] = []
  if (input.rules.allergies.length) {
    const names = input.rules.allergies.map((a) => ALLERGEN_LABELS[a].toLowerCase()).join(', ')
    notes.push(`Alergias marcadas: ${names}. Nenhum alimento com elas entrou no cardápio, mas confira sempre o rótulo.`)
  }
  // Portions have sensible maximums, so a big target in few meals (or few protein foods) can fall short: say so.
  if (kcal < input.kcal * 0.94) {
    const more = input.mealsPerDay < 6 ? 'Escolher mais refeições por dia resolve.' : 'Porções um pouco maiores resolvem.'
    notes.push(
      `Com ${input.mealsPerDay} refeições não coube tudo: o cardápio soma ~${kcal.toLocaleString('pt-BR')} kcal (meta: ${input.kcal.toLocaleString('pt-BR')}). ${more}`,
    )
  }
  if (protein < input.proteinG * 0.85) {
    notes.push(
      `Com as restrições escolhidas, o cardápio chega a ~${protein} g de proteína (meta: ${input.proteinG} g). Um nutricionista pode indicar outras fontes.`,
    )
  }
  if (input.minor) {
    notes.push('Você tem menos de 18 anos: valide este plano com um nutricionista ou médico. Suplementos (whey, creatina) ficaram de fora.')
  }
  notes.push('Valores da tabela TACO (UNICAMP): são estimativas. Pese-se 1 vez por semana e ajuste pelo que a balança mostrar.')

  return {
    createdAt: input.now,
    kcal: input.kcal,
    proteinG: input.proteinG,
    carbsG,
    fatG,
    meals,
    allergies: [...input.rules.allergies],
    avoidTerms: avoidTermsFor(input.rules.allergies, input.rules.dislikedFoodIds),
    swaps: swapRows(work, input),
    notes,
  }
}
