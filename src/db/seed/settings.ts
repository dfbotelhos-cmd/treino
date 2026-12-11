import type { Settings } from '../../types/domain'

export const defaultSettings: Settings = {
  id: 'app',
  // From the brief: dumbbells 2 kg (per dumbbell), plates 2.5 kg, machines 5 kg.
  // Cable stacks default to the machine value; bodyweight lifts add plates (2.5 kg).
  loadIncrements: {
    dumbbell: 2,
    barbell: 2.5,
    plateLoaded: 2.5,
    machine: 5,
    cable: 5,
    bodyweight: 2.5,
  },
  deloadEveryWeeks: 6,
  soundEnabled: true,
  vibrationEnabled: true,
  dietTargets: { kcal: 3000, proteinG: 160 },
  heightCm: 168,
  bodyWeightGoal: { startDate: '2026-12-01', startKg: 57, targetDate: '2027-07-01', targetKg: 64 },
}
