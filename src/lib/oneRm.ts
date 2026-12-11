/**
 * Estimated 1-rep max, Epley formula: weight × (1 + reps / 30).
 * 1 rep = the weight itself; no weight or no reps = 0.
 */
export function epley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0
  if (reps === 1) return weightKg
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}
