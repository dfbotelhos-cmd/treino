import type { TrainingTime } from '../../types/plan'

/* Meals of the day: how many, when, which share of the calories, and which foods can fill each role. */

export type MealKind = 'breakfast' | 'snack' | 'main' | 'supper'
export type Role = 'carb' | 'protein' | 'legume' | 'fruit' | 'veg' | 'fat' | 'sweet'

export interface Slot {
  id: string
  name: string
  time: string
  kind: MealKind
  share: number
  workout?: 'pre' | 'post'
}

const SLOTS: Record<string, Omit<Slot, 'share'>> = {
  cafe: { id: 'cafe', name: 'Café da manhã', time: '~7h', kind: 'breakfast' },
  'lanche-manha': { id: 'lanche-manha', name: 'Lanche da manhã', time: '~10h', kind: 'snack' },
  almoco: { id: 'almoco', name: 'Almoço', time: '~12h30', kind: 'main' },
  'lanche-tarde': { id: 'lanche-tarde', name: 'Lanche da tarde', time: '~16h', kind: 'snack' },
  jantar: { id: 'jantar', name: 'Jantar', time: '~19h30', kind: 'main' },
  ceia: { id: 'ceia', name: 'Ceia', time: 'Antes de dormir', kind: 'supper' },
}

/** Share of the day's calories per meal: the big meals carry most of it. */
const LAYOUTS: Record<number, [string, number][]> = {
  3: [['cafe', 0.25], ['almoco', 0.4], ['jantar', 0.35]],
  4: [['cafe', 0.25], ['almoco', 0.35], ['lanche-tarde', 0.15], ['jantar', 0.25]],
  5: [['cafe', 0.2], ['almoco', 0.3], ['lanche-tarde', 0.15], ['jantar', 0.25], ['ceia', 0.1]],
  6: [['cafe', 0.2], ['lanche-manha', 0.1], ['almoco', 0.25], ['lanche-tarde', 0.15], ['jantar', 0.2], ['ceia', 0.1]],
}

/** Meals of the day, with the one before and the one after training marked. */
export function mealSlots(mealsPerDay: number, trainingTime: TrainingTime): Slot[] {
  const layout = LAYOUTS[Math.min(6, Math.max(3, Math.round(mealsPerDay)))] ?? []
  const slots: Slot[] = layout.map(([id, share]) => ({ ...(SLOTS[id] as Omit<Slot, 'share'>), share }))
  const has = (id: string) => slots.some((s) => s.id === id)
  const [pre, post] =
    trainingTime === 'morning'
      ? ['cafe', slots[1]?.id ?? 'almoco']
      : trainingTime === 'afternoon'
        ? ['almoco', has('lanche-tarde') ? 'lanche-tarde' : 'jantar']
        : [has('lanche-tarde') ? 'lanche-tarde' : 'almoco', 'jantar']
  return slots.map((s) => (s.id === pre ? { ...s, workout: 'pre' } : s.id === post ? { ...s, workout: 'post' } : s))
}

export function slotName(slot: Slot): string {
  if (slot.workout === 'pre') return `${slot.name} (pré-treino)`
  if (slot.workout === 'post') return `${slot.name} (pós-treino)`
  return slot.name
}

/**
 * Roles of each kind of meal and the foods that can fill them, in order of preference.
 * "scale": the portion is computed to hit the meal's protein or calories; the others are fixed.
 */
export const ROLES: Record<MealKind, { role: Role; options: string[]; scale?: 'protein' | 'kcal' }[]> = {
  breakfast: [
    { role: 'carb', options: ['pao-frances', 'cuscuz', 'tapioca', 'pao-integral', 'aveia'], scale: 'kcal' },
    { role: 'protein', options: ['ovo', 'mussarela', 'queijo-minas', 'iogurte', 'amendoim'], scale: 'protein' },
    { role: 'fruit', options: ['banana', 'mamao', 'maca', 'melancia', 'uva', 'laranja'] },
    { role: 'sweet', options: ['mel'] },
  ],
  snack: [
    { role: 'carb', options: ['pao-integral', 'aveia', 'tapioca', 'cuscuz'], scale: 'kcal' },
    { role: 'protein', options: ['iogurte', 'queijo-minas', 'amendoim', 'castanha-caju', 'castanha-para'], scale: 'protein' },
    { role: 'fruit', options: ['banana', 'maca', 'uva', 'mamao', 'laranja'] },
  ],
  main: [
    { role: 'carb', options: ['arroz', 'batata-doce', 'batata', 'mandioca', 'arroz-integral'], scale: 'kcal' },
    { role: 'legume', options: ['feijao-carioca', 'feijao-preto', 'lentilha'] },
    { role: 'protein', options: ['frango', 'patinho', 'carne-moida', 'merluza', 'ovo', 'atum', 'sardinha'], scale: 'protein' },
    { role: 'veg', options: ['alface+tomate', 'cenoura+pepino', 'brocolis+abobrinha', 'chuchu+cenoura'] },
    { role: 'fat', options: ['azeite'] },
    { role: 'fruit', options: ['maca', 'melancia', 'uva', 'laranja', 'mamao', 'banana'] },
  ],
  supper: [
    { role: 'protein', options: ['iogurte', 'queijo-minas', 'ovo', 'amendoim', 'castanha-caju'], scale: 'protein' },
    { role: 'carb', options: ['aveia', 'pao-integral', 'tapioca'], scale: 'kcal' },
  ],
}

/** Fixed portions (grams) of the roles that are not scaled. */
export const FIXED_GRAMS: Partial<Record<Role, number>> = { legume: 100, veg: 50, fat: 10, sweet: 15 }

export function mealWhy(slot: Slot, names: Partial<Record<Role, string>>, dairySupper: boolean): string {
  if (slot.workout === 'post') {
    return 'Pós-treino (até 1 h depois): o carboidrato repõe a energia gasta e a proteína ajuda o músculo a se recuperar.'
  }
  if (slot.workout === 'pre') {
    return slot.kind === 'breakfast'
      ? 'Pré-treino (1 h antes): carboidrato fácil de digerir e pouca gordura, para ter energia sem se sentir pesado.'
      : 'Pré-treino (1 a 2 h antes): carboidrato para treinar com energia, sem pesar.'
  }
  switch (slot.kind) {
    case 'breakfast':
      return 'Carboidrato para a energia da manhã e proteína para começar o dia.'
    case 'snack':
      return 'Lanche para chegar à próxima refeição sem fome, somando proteína.'
    case 'supper':
      return dairySupper
        ? 'Antes de dormir: a proteína do leite é digerida devagar e ajuda o músculo a se recuperar durante a noite.'
        : 'Fecha o dia com proteína e um pouco de carboidrato.'
    case 'main': {
      const riceBeans = names.carb?.startsWith('arroz') && names.legume?.startsWith('feijão')
      const energy = names.carb && names.legume ? `${names.carb} e ${names.legume} dão energia${riceBeans ? ' (juntos, se completam em proteína)' : ''}` : 'o carboidrato dá energia'
      const protein = names.protein ? `${names.protein} é a proteína principal` : 'o feijão é a fonte de proteína'
      return `Prato completo: ${energy}, ${protein}, a salada traz fibras e o azeite soma calorias sem volume.`
    }
  }
}
