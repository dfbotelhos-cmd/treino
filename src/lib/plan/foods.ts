import type { Allergen, DietStyle } from '../../types/plan'

/*
 * Food table for the menus built from the first questions.
 * Values per 100 g from TACO (Tabela Brasileira de Composição de Alimentos, NEPA/UNICAMP),
 * checked on 11/12/2026 against tabelatacoonline.com.br, which reproduces TACO.
 */

export type FoodGroup = 'carb' | 'legume' | 'protein' | 'dairy' | 'nuts' | 'fruit' | 'veg' | 'extra'
type Animal = 'redMeat' | 'poultry' | 'fish' | 'egg' | 'dairy'

export interface Food {
  id: string
  /** Short name used in the menu ("arroz branco"). */
  name: string
  /** Name in TACO. */
  taco: string
  group: FoodGroup
  kcal: number
  protein: number
  fat: number
  carbs: number
  /** Portion limits in grams and the rounding step. */
  min: number
  max: number
  step: number
  /** Household unit, when the food is counted ("2 pães franceses"). */
  unit?: { grams: number; one: string; many: string }
  allergens: Allergen[]
  animal?: Animal
}

type Row = [id: string, name: string, taco: string, group: FoodGroup, kcal: number, protein: number, fat: number, carbs: number, min: number, max: number, step: number]

const ROWS: Row[] = [
  ['arroz', 'arroz branco', 'Arroz, tipo 1, cozido', 'carb', 128, 2.5, 0.2, 28.1, 60, 300, 10],
  ['arroz-integral', 'arroz integral', 'Arroz, integral, cozido', 'carb', 124, 2.6, 1.0, 25.8, 60, 300, 10],
  ['batata', 'batata cozida', 'Batata, inglesa, cozida', 'carb', 52, 1.2, 0, 11.9, 100, 450, 10],
  ['batata-doce', 'batata-doce cozida', 'Batata, doce, cozida', 'carb', 77, 0.6, 0.1, 18.4, 80, 350, 10],
  ['mandioca', 'mandioca cozida', 'Mandioca, cozida', 'carb', 125, 0.6, 0.3, 30.1, 60, 250, 10],
  ['pao-frances', 'pão francês', 'Pão, trigo, francês', 'carb', 300, 8.0, 3.1, 58.6, 50, 200, 50],
  ['pao-integral', 'pão de forma integral', 'Pão, trigo, forma, integral', 'carb', 253, 9.4, 3.7, 49.9, 50, 150, 25],
  ['cuscuz', 'cuscuz de milho', 'Cuscuz, de milho, cozido com sal', 'carb', 113, 2.2, 0.7, 25.3, 80, 300, 10],
  ['tapioca', 'tapioca (goma)', 'Polvilho, doce', 'carb', 351, 0.4, 0, 86.8, 30, 90, 10],
  ['aveia', 'aveia em flocos', 'Aveia, flocos, crua', 'carb', 394, 13.9, 8.5, 66.6, 20, 80, 10],
  ['feijao-carioca', 'feijão carioca', 'Feijão, carioca, cozido', 'legume', 76, 4.8, 0.5, 13.6, 60, 300, 10],
  ['feijao-preto', 'feijão preto', 'Feijão, preto, cozido', 'legume', 77, 4.5, 0.5, 14.0, 60, 300, 10],
  ['lentilha', 'lentilha', 'Lentilha, cozida', 'legume', 93, 6.3, 0.5, 16.3, 60, 300, 10],
  ['frango', 'peito de frango grelhado', 'Frango, peito, sem pele, grelhado', 'protein', 159, 32.0, 2.5, 0, 100, 250, 10],
  ['patinho', 'patinho grelhado', 'Carne, bovina, patinho, sem gordura, grelhado', 'protein', 219, 35.9, 7.3, 0, 100, 250, 10],
  ['carne-moida', 'carne moída', 'Carne, bovina, acém, moído, cozido', 'protein', 212, 26.7, 10.9, 0, 100, 250, 10],
  ['merluza', 'filé de merluza assado', 'Merluza, filé, assado', 'protein', 122, 26.6, 0.9, 0, 120, 300, 10],
  ['atum', 'atum em lata', 'Atum, conserva em óleo', 'protein', 166, 26.2, 6.0, 0, 60, 170, 10],
  ['sardinha', 'sardinha em lata', 'Sardinha, conserva em óleo', 'protein', 285, 15.9, 24.0, 0, 60, 125, 5],
  ['ovo', 'ovo cozido', 'Ovo, de galinha, inteiro, cozido/10minutos', 'protein', 146, 13.3, 9.5, 0.6, 50, 150, 50],
  ['mussarela', 'mussarela', 'Queijo, mozarela', 'dairy', 330, 22.6, 25.2, 3.0, 20, 60, 20],
  ['queijo-minas', 'queijo minas frescal', 'Queijo, minas, frescal', 'dairy', 264, 17.4, 20.2, 3.2, 30, 90, 30],
  ['iogurte', 'iogurte natural', 'Iogurte, natural', 'dairy', 51, 4.1, 3.0, 1.9, 170, 340, 170],
  ['amendoim', 'amendoim torrado', 'Amendoim, torrado, salgado', 'nuts', 606, 22.5, 54.0, 18.7, 15, 60, 5],
  ['castanha-para', 'castanha-do-pará', 'Castanha-do-Brasil, crua', 'nuts', 643, 14.5, 63.5, 15.1, 10, 30, 5],
  ['castanha-caju', 'castanha de caju', 'Castanha-de-caju, torrada, salgada', 'nuts', 570, 18.5, 46.3, 29.1, 15, 45, 5],
  ['banana', 'banana prata', 'Banana, prata, crua', 'fruit', 98, 1.3, 0.1, 26.0, 80, 160, 80],
  ['maca', 'maçã', 'Maçã, Fuji, com casca, crua', 'fruit', 56, 0.3, 0, 15.2, 130, 130, 130],
  ['mamao', 'mamão papaia', 'Mamão, Papaia, cru', 'fruit', 40, 0.5, 0.1, 10.4, 150, 150, 150],
  ['laranja', 'laranja pera', 'Laranja, pêra, crua', 'fruit', 37, 1.0, 0.1, 8.9, 180, 180, 180],
  ['melancia', 'melancia', 'Melancia, crua', 'fruit', 33, 0.9, 0, 8.1, 200, 200, 200],
  ['uva', 'uva itália', 'Uva, Itália, crua', 'fruit', 53, 0.7, 0.2, 13.6, 100, 100, 100],
  ['abacate', 'abacate', 'Abacate, cru', 'fruit', 96, 1.2, 8.4, 6.0, 100, 100, 100],
  ['alface', 'alface', 'Alface, crespa, crua', 'veg', 11, 1.3, 0.2, 1.7, 50, 50, 50],
  ['tomate', 'tomate', 'Tomate, com semente, cru', 'veg', 15, 1.1, 0.2, 3.1, 50, 50, 50],
  ['cenoura', 'cenoura', 'Cenoura, crua', 'veg', 34, 1.3, 0.2, 7.7, 50, 50, 50],
  ['pepino', 'pepino', 'Pepino, cru', 'veg', 10, 0.9, 0, 2.0, 50, 50, 50],
  ['brocolis', 'brócolis', 'Brócolis, cozido', 'veg', 25, 2.1, 0.5, 4.4, 50, 50, 50],
  ['abobrinha', 'abobrinha', 'Abobrinha, italiana, cozida', 'veg', 15, 1.1, 0.2, 3.0, 50, 50, 50],
  ['chuchu', 'chuchu', 'Chuchu, cozido', 'veg', 19, 0.4, 0, 4.8, 50, 50, 50],
  ['azeite', 'azeite de oliva', 'Azeite, de oliva, extra virgem', 'extra', 884, 0, 100, 0, 5, 10, 5],
  ['mel', 'mel', 'Mel, de abelha', 'extra', 309, 0, 0, 84.0, 15, 15, 15],
]

const UNITS: Record<string, Food['unit']> = {
  'pao-frances': { grams: 50, one: 'pão francês', many: 'pães franceses' },
  'pao-integral': { grams: 25, one: 'fatia de pão integral', many: 'fatias de pão integral' },
  ovo: { grams: 50, one: 'ovo cozido', many: 'ovos cozidos' },
  mussarela: { grams: 20, one: 'fatia de mussarela', many: 'fatias de mussarela' },
  'queijo-minas': { grams: 30, one: 'fatia de queijo minas', many: 'fatias de queijo minas' },
  iogurte: { grams: 170, one: 'pote de iogurte natural', many: 'potes de iogurte natural' },
  banana: { grams: 80, one: 'banana prata', many: 'bananas prata' },
  maca: { grams: 130, one: 'maçã', many: 'maçãs' },
  laranja: { grams: 180, one: 'laranja', many: 'laranjas' },
  azeite: { grams: 10, one: 'col. sopa rasa de azeite', many: 'col. sopa rasas de azeite' },
  mel: { grams: 15, one: 'col. sopa de mel', many: 'col. sopa de mel' },
}

const ALLERGENS_BY_FOOD: Record<string, Allergen[]> = {
  'pao-frances': ['gluten'],
  'pao-integral': ['gluten'],
  aveia: ['gluten'],
  ovo: ['egg'],
  mussarela: ['milk'],
  'queijo-minas': ['milk'],
  iogurte: ['milk'],
  amendoim: ['peanut'],
  'castanha-para': ['treeNuts'],
  'castanha-caju': ['treeNuts'],
  merluza: ['fish'],
  atum: ['fish'],
  sardinha: ['fish'],
}

const ANIMAL: Record<string, Animal> = {
  frango: 'poultry',
  patinho: 'redMeat',
  'carne-moida': 'redMeat',
  merluza: 'fish',
  atum: 'fish',
  sardinha: 'fish',
  ovo: 'egg',
  mussarela: 'dairy',
  'queijo-minas': 'dairy',
  iogurte: 'dairy',
}

export const FOODS: Food[] = ROWS.map(([id, name, taco, group, kcal, protein, fat, carbs, min, max, step]) => ({
  id,
  name,
  taco,
  group,
  kcal,
  protein,
  fat,
  carbs,
  min,
  max,
  step,
  ...(UNITS[id] ? { unit: UNITS[id] } : {}),
  allergens: ALLERGENS_BY_FOOD[id] ?? [],
  ...(ANIMAL[id] ? { animal: ANIMAL[id] } : {}),
}))

export const FOOD_BY_ID = new Map(FOODS.map((f) => [f.id, f]))

/** The word people type for a food ("omelete de ovo" must hit "ovo cozido"); the name when it is already plain. */
const SEARCH_TERMS: Record<string, string> = {
  'batata-doce': 'batata-doce',
  mandioca: 'mandioca',
  cuscuz: 'cuscuz',
  tapioca: 'tapioca',
  aveia: 'aveia',
  frango: 'frango',
  patinho: 'patinho',
  merluza: 'merluza',
  atum: 'atum',
  sardinha: 'sardinha',
  ovo: 'ovo',
  'queijo-minas': 'queijo minas',
  iogurte: 'iogurte',
  amendoim: 'amendoim',
  banana: 'banana',
  mamao: 'mamão',
  laranja: 'laranja',
  uva: 'uva',
}

export function foodTerm(food: Food): string {
  return SEARCH_TERMS[food.id] ?? food.name
}

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  milk: 'Leite / lactose',
  egg: 'Ovo',
  peanut: 'Amendoim',
  treeNuts: 'Castanhas',
  gluten: 'Glúten (trigo, aveia)',
  soy: 'Soja',
  fish: 'Peixe',
  shellfish: 'Frutos do mar',
}

/** Words that name each allergen in any food text: shown in red on the diet screen. */
export const ALLERGEN_TERMS: Record<Allergen, string[]> = {
  milk: ['leite', 'iogurte', 'queijo', 'mussarela', 'requeijão', 'manteiga', 'whey', 'creme de leite', 'lactose'],
  egg: ['ovo', 'maionese'],
  peanut: ['amendoim', 'paçoca'],
  treeNuts: ['castanha', 'castanha-do-pará', 'nozes', 'amêndoa', 'avelã', 'pistache', 'macadâmia'],
  gluten: ['trigo', 'pão', 'macarrão', 'aveia', 'cevada', 'centeio', 'biscoito', 'bolo', 'farinha de trigo', 'glúten'],
  soy: ['soja', 'tofu', 'shoyu'],
  fish: ['peixe', 'atum', 'sardinha', 'merluza', 'salmão', 'tilápia', 'bacalhau'],
  shellfish: ['camarão', 'lagosta', 'caranguejo', 'marisco', 'lula', 'polvo', 'siri', 'frutos do mar'],
}

const STYLE_EXCLUDES: Record<DietStyle, Animal[]> = {
  omnivore: [],
  noRedMeat: ['redMeat'],
  vegetarian: ['redMeat', 'poultry', 'fish'],
  vegan: ['redMeat', 'poultry', 'fish', 'egg', 'dairy'],
}

export interface FoodRules {
  style: DietStyle
  allergies: readonly Allergen[]
  dislikedFoodIds: readonly string[]
}

/** Allergens, diet style and foods the person does not eat: such a food never enters the menu. */
export function foodAllowed(food: Food, rules: FoodRules): boolean {
  if (rules.dislikedFoodIds.includes(food.id)) return false
  if (food.allergens.some((a) => rules.allergies.includes(a))) return false
  return !(food.animal && STYLE_EXCLUDES[rules.style].includes(food.animal))
}

/** "2 pães franceses (100 g)", "120 g de peito de frango grelhado". */
export function portionText(food: Food, grams: number): string {
  if (food.unit) {
    const count = Math.round((grams / food.unit.grams) * 10) / 10
    const label = count <= 1 ? food.unit.one : food.unit.many
    return `${String(count).replace('.', ',')} ${label} (${grams} g)`
  }
  return `${grams} g de ${food.name}`
}

export function macrosOf(food: Food, grams: number) {
  const f = grams / 100
  return { kcal: food.kcal * f, protein: food.protein * f, fat: food.fat * f, carbs: food.carbs * f }
}
