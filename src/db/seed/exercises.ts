import type { Equipment, Exercise, MuscleGroup } from '../../types/domain'

/*
 * Exercise library seeded from docs/treino-hipertrofia-v1.md.
 * - Exec seconds for Push and Pull are derived from the doc's "Tempo" column
 *   (time = sets × (exec + rest)), so Push = 60 min and Pull = 71.5 min exactly.
 * - Exercises without a time in the doc use 60 s (compound) / 40 s (isolation),
 *   the same pattern as Push/Pull.
 * - Muscles and equipment follow standard anatomy; review them in the app.
 */

interface Def {
  id: string
  name: string
  primary: MuscleGroup
  secondary?: MuscleGroup[]
  equipment: Equipment
  compound: boolean
  unilateral?: boolean
  exec: number
  technique?: string
}

const DESCENT = 'Descida controlada (2–3 s), amplitude completa.'

const defs: Def[] = [
  // Push
  { id: 'supino-inclinado-halteres', name: 'Supino inclinado c/ halteres (30°)', primary: 'chest', secondary: ['frontDelts', 'triceps'], equipment: 'dumbbell', compound: true, exec: 60, technique: 'Banco a 30°.' },
  { id: 'supino-reto', name: 'Supino reto', primary: 'chest', secondary: ['frontDelts', 'triceps'], equipment: 'barbell', compound: true, exec: 60 },
  { id: 'crucifixo-maquina', name: 'Crucifixo máquina', primary: 'chest', secondary: ['frontDelts'], equipment: 'machine', compound: false, exec: 60 },
  { id: 'crossover-baixo', name: 'Crossover baixo', primary: 'chest', secondary: ['frontDelts'], equipment: 'cable', compound: false, exec: 60 },
  { id: 'desenvolvimento-halteres', name: 'Desenvolvimento c/ halteres', primary: 'frontDelts', secondary: ['sideDelts', 'triceps'], equipment: 'dumbbell', compound: true, exec: 60 },
  { id: 'elevacao-lateral', name: 'Elevação lateral', primary: 'sideDelts', equipment: 'dumbbell', compound: false, exec: 30 },
  { id: 'triceps-frances', name: 'Tríceps francês (acima da cabeça)', primary: 'triceps', equipment: 'dumbbell', compound: false, exec: 40 },
  { id: 'triceps-pulley', name: 'Tríceps pulley', primary: 'triceps', equipment: 'cable', compound: false, exec: 40 },
  // Pull
  { id: 'puxada-alta', name: 'Puxada alta', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'cable', compound: true, exec: 60 },
  { id: 'remada-t', name: 'Remada T', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'plateLoaded', compound: true, exec: 40 },
  { id: 'remada-baixa', name: 'Remada baixa', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'cable', compound: true, exec: 40 },
  { id: 'pulldown-bracos-estendidos', name: 'Pull down (braços estendidos)', primary: 'back', equipment: 'cable', compound: false, exec: 40 },
  { id: 'rosca-45', name: 'Rosca 45°', primary: 'biceps', secondary: ['forearms'], equipment: 'dumbbell', compound: false, exec: 75 },
  { id: 'rosca-scott', name: 'Rosca scott', primary: 'biceps', secondary: ['forearms'], equipment: 'barbell', compound: false, exec: 90 },
  { id: 'rosca-martelo', name: 'Rosca martelo', primary: 'biceps', secondary: ['forearms'], equipment: 'dumbbell', compound: false, exec: 60 },
  { id: 'crucifixo-invertido', name: 'Crucifixo invertido', primary: 'rearDelts', secondary: ['back'], equipment: 'machine', compound: false, exec: 50 },
  { id: 'rosca-inversa', name: 'Rosca inversa', primary: 'forearms', secondary: ['biceps'], equipment: 'barbell', compound: false, exec: 45 },
  // Pernas A
  { id: 'agachamento-livre', name: 'Agachamento livre', primary: 'quads', secondary: ['glutes', 'adductors'], equipment: 'barbell', compound: true, exec: 60 },
  { id: 'agachamento-hack', name: 'Agachamento hack', primary: 'quads', secondary: ['glutes'], equipment: 'plateLoaded', compound: true, exec: 60 },
  { id: 'leg-press-45', name: 'Leg press 45°', primary: 'quads', secondary: ['glutes', 'adductors'], equipment: 'plateLoaded', compound: true, exec: 60 },
  { id: 'afundo-bulgaro', name: 'Afundo búlgaro', primary: 'quads', secondary: ['glutes'], equipment: 'dumbbell', compound: true, unilateral: true, exec: 60 },
  { id: 'cadeira-extensora', name: 'Cadeira extensora', primary: 'quads', equipment: 'machine', compound: false, exec: 40 },
  { id: 'mesa-flexora', name: 'Mesa flexora', primary: 'hamstrings', equipment: 'machine', compound: false, exec: 40 },
  { id: 'panturrilha-em-pe', name: 'Panturrilha em pé', primary: 'calves', equipment: 'machine', compound: false, exec: 40, technique: 'Pausa de 1–2 s embaixo.' },
  // Upper B
  { id: 'puxada-alta-aberta', name: 'Puxada alta pegada aberta', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'cable', compound: true, exec: 60 },
  { id: 'supino-inclinado-maquina', name: 'Supino inclinado na máquina', primary: 'chest', secondary: ['frontDelts', 'triceps'], equipment: 'machine', compound: true, exec: 60 },
  { id: 'supino-inclinado-smith', name: 'Supino inclinado no Smith', primary: 'chest', secondary: ['frontDelts', 'triceps'], equipment: 'barbell', compound: true, exec: 60 },
  { id: 'remada-serrote', name: 'Remada serrote', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'dumbbell', compound: true, unilateral: true, exec: 60 },
  { id: 'remada-maquina', name: 'Remada máquina', primary: 'back', secondary: ['biceps', 'rearDelts'], equipment: 'machine', compound: true, exec: 60 },
  { id: 'paralelas', name: 'Paralelas (tronco inclinado)', primary: 'chest', secondary: ['triceps', 'frontDelts'], equipment: 'bodyweight', compound: true, exec: 60, technique: 'Tronco inclinado à frente.' },
  { id: 'pullover-cabo', name: 'Pullover no cabo', primary: 'back', equipment: 'cable', compound: false, exec: 40 },
  { id: 'rosca-inclinada-halteres', name: 'Rosca inclinada c/ halteres', primary: 'biceps', secondary: ['forearms'], equipment: 'dumbbell', compound: false, exec: 40 },
  { id: 'triceps-testa', name: 'Tríceps testa', primary: 'triceps', equipment: 'barbell', compound: false, exec: 40 },
  // Pernas B
  { id: 'stiff', name: 'Stiff / terra romeno', primary: 'hamstrings', secondary: ['glutes'], equipment: 'barbell', compound: true, exec: 60 },
  { id: 'hip-thrust', name: 'Hip thrust', primary: 'glutes', secondary: ['hamstrings'], equipment: 'barbell', compound: true, exec: 60 },
  { id: 'leg-press-pes-altos', name: 'Leg press pés altos', primary: 'quads', secondary: ['glutes', 'hamstrings'], equipment: 'plateLoaded', compound: true, exec: 60 },
  { id: 'cadeira-flexora-sentada', name: 'Cadeira flexora sentada', primary: 'hamstrings', equipment: 'machine', compound: false, exec: 40 },
  { id: 'cadeira-adutora', name: 'Cadeira adutora', primary: 'adductors', equipment: 'machine', compound: false, exec: 40 },
  { id: 'panturrilha-sentada', name: 'Panturrilha sentada', primary: 'calves', equipment: 'machine', compound: false, exec: 40 },
  { id: 'elevacao-lateral-cabo', name: 'Elevação lateral no cabo', primary: 'sideDelts', equipment: 'cable', compound: false, exec: 40 },
  // Removed from the old plan: library only, used as substitutes
  { id: 'crucifixo', name: 'Crucifixo', primary: 'chest', secondary: ['frontDelts'], equipment: 'dumbbell', compound: false, exec: 40 },
  { id: 'crossover-alto', name: 'Crossover alto', primary: 'chest', secondary: ['frontDelts'], equipment: 'cable', compound: false, exec: 40 },
  { id: 'rosca-direta', name: 'Rosca direta', primary: 'biceps', secondary: ['forearms'], equipment: 'barbell', compound: false, exec: 40 },
  { id: 'rosca-direta-antebraco', name: 'Rosca direta de antebraço', primary: 'forearms', equipment: 'barbell', compound: false, exec: 40 },
]

/** Substitute pairs (stored in both directions). */
const substitutePairs: [string, string][] = [
  ['crucifixo-maquina', 'crossover-baixo'],
  ['crucifixo-maquina', 'crucifixo'],
  ['crossover-baixo', 'crossover-alto'],
  ['agachamento-livre', 'agachamento-hack'],
  ['leg-press-pes-altos', 'agachamento-hack'],
  ['supino-inclinado-maquina', 'supino-inclinado-smith'],
  ['remada-serrote', 'remada-maquina'],
  ['rosca-scott', 'rosca-direta'],
  ['rosca-45', 'rosca-inclinada-halteres'],
  ['rosca-inversa', 'rosca-direta-antebraco'],
  ['triceps-frances', 'triceps-testa'],
]

function substitutesOf(id: string): string[] {
  return substitutePairs.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []))
}

export const seedExercises: Exercise[] = defs.map((d) => ({
  id: d.id,
  name: d.name,
  primaryMuscle: d.primary,
  secondaryMuscles: d.secondary ?? [],
  equipment: d.equipment,
  isCompound: d.compound,
  isUnilateral: d.unilateral ?? false,
  techniqueNotes: [d.technique, DESCENT].filter(Boolean).join(' '),
  defaultExecSecondsPerSet: d.exec,
  substituteIds: substitutesOf(d.id),
}))

const SEED_INDEX = new Map(defs.map((d, i) => [d.id, i]))

/**
 * The library in the doc's order, which is its priority within each muscle (the database returns it sorted by id).
 * Exercises the person created come last, by name.
 */
export function inSeedOrder(list: readonly Exercise[]): Exercise[] {
  const rank = (e: Exercise) => SEED_INDEX.get(e.id) ?? defs.length
  return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'pt-BR'))
}
