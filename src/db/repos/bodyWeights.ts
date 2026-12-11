import { db } from '../db'

export const BODY_KG_RANGE = { min: 30, max: 200 } as const

/** One weigh-in per day: saving the same date again replaces it. Rounded to 0.1 kg. */
export async function saveBodyWeight(date: string, kg: number): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`invalid date: ${date}`)
  if (!(kg >= BODY_KG_RANGE.min && kg <= BODY_KG_RANGE.max)) throw new Error(`invalid weight: ${kg}`)
  await db.bodyWeights.put({ date, kg: Math.round(kg * 10) / 10 })
}

export async function deleteBodyWeight(date: string): Promise<void> {
  await db.bodyWeights.delete(date)
}
