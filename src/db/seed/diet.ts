/* Diet data from docs/dieta-ganho-massa-v1.md (v1.4). Same menu every day: the doc has one base menu. */

export interface Meal {
  id: string
  time: string
  name: string
  description: string
  kcal: number
  proteinG: number
  why: string
}

export const meals: Meal[] = [
  {
    id: 'breakfast',
    time: '~6h30',
    name: 'Café da manhã = pré-treino (1 h antes)',
    description: '2 pães franceses com 1 fatia de mussarela + 2 ovos mexidos + 1 banana + 1 col. sopa de mel (no pão ou na banana) + água ou café preto',
    kcal: 630,
    proteinG: 26,
    why: 'Pão, banana e mel são carboidrato fácil de digerir = energia para treinar. Mussarela soma proteína e cálcio. Ovos dão proteína sem pesar. Pouca gordura para não ficar "estufado" no treino.',
  },
  {
    id: 'post-workout',
    time: 'Até 1 h após o treino',
    name: 'Pós-treino',
    description: '200 g de açaí batido com 1 scoop (30 g) de whey + 1 banana + 30 g de granola',
    kcal: 560,
    proteinG: 29,
    why: 'Açaí, banana e granola repõem o glicogênio gasto. Whey é proteína de absorção rápida (~24 g/scoop), ideal logo depois do treino. Açaí é pobre em vitamina C.',
  },
  {
    id: 'lunch',
    time: '~12h',
    name: 'Almoço (antes da escola)',
    description: '200 g arroz + 1 concha cheia de feijão + 100 g frango + salada (alface, pepino, cenoura) com 1 col. sopa azeite + 1 fruta (maçã, pera, uva ou melancia)',
    kcal: 700,
    proteinG: 42,
    why: 'Arroz + feijão se completam em aminoácidos; frango = proteína magra; azeite soma 90 kcal sem volume. Salada e fruta escolhidas com pouca vitamina C.',
  },
  {
    id: 'school-snack',
    time: '~15h30',
    name: 'Lanche na escola',
    description: 'Sanduíche de 2 fatias de pão integral com 2 col. sopa de pasta de amendoim + 1 maçã',
    kcal: 380,
    proteinG: 14,
    why: 'Não estraga fora da geladeira. Pasta de amendoim tem muita caloria em pouco volume.',
  },
  {
    id: 'dinner',
    time: '~19h',
    name: 'Jantar',
    description: '150 g arroz + 100 g feijão + 100 g carne moída (pronta) + legumes refogados no azeite (abobrinha, cenoura, chuchu)',
    kcal: 635,
    proteinG: 37,
    why: 'Carne vermelha traz ferro, zinco e creatina natural; mantém a recuperação muscular no resto do dia. A carne moída comum tem mais gordura que o patinho, o que soma ~60 kcal a mais — ajuda no superávit.',
  },
  {
    id: 'supper',
    time: 'Antes de dormir',
    name: 'Ceia',
    description: '1 iogurte natural (170 g) + 30 g granola',
    kcal: 240,
    proteinG: 10,
    why: 'Proteína do leite (caseína) é digerida devagar e alimenta o músculo durante o sono.',
  },
]

/** "Evitar ou limitar" list (vitamin C). Matched case- and accent-insensitively. */
export const avoidFoods: string[] = [
  'laranja', 'limão', 'tangerina', 'acerola', 'caju', 'goiaba', 'kiwi', 'morango', 'mamão', 'manga',
  'abacaxi', 'pimentão', 'brócolis', 'couve', 'suco cítrico', 'sucos cítricos', 'vitamina C',
]

export const safeFoods: string[] = [
  'banana', 'maçã', 'pera', 'uva', 'melancia', 'açaí', 'alface', 'pepino', 'cenoura', 'abobrinha', 'chuchu',
]

export const labelWarning =
  'Confira o rótulo de granola, whey e sucos de caixinha: alguns são enriquecidos com vitamina C.'

export const swaps: string[][] = [
  ['100 g frango', '100 g carne moída', '120 g peixe', '3 ovos', '1 lata de atum'],
  ['200 g arroz', '200 g macarrão cozido', '300 g batata/mandioca', '4 fatias de pão'],
  ['Pão francês (café)', 'tapioca (60 g de goma)', 'cuscuz (100 g)'],
  ['Mel (café)', '1 col. sopa de geleia', '2 tâmaras'],
  ['Fruta do almoço', 'maçã, pera, uva ou melancia'],
  ['Lanche da escola', '2 paçocas + 30 g castanhas + 1 maçã', 'sanduíche de atum (comer em até 3 h ou levar com gelo)'],
  ['Granola', '30 g aveia', '1 col. sopa de mel'],
  ['Whey: 1 scoop', '3 ovos ou 100 g de frango, se acabar'],
]
