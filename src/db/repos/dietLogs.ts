import { db } from '../db'

/** Marks a meal as done on a date, or unmarks it. One record per day. */
export async function toggleMeal(date: string, mealId: string): Promise<void> {
  await db.transaction('rw', db.dietLogs, async () => {
    const log = (await db.dietLogs.get(date)) ?? { date, doneMealIds: [] }
    const doneMealIds = log.doneMealIds.includes(mealId)
      ? log.doneMealIds.filter((id) => id !== mealId)
      : [...log.doneMealIds, mealId]
    await db.dietLogs.put({ date, doneMealIds })
  })
}
