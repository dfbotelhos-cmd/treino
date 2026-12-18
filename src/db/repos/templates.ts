import { db } from '../db'
import { newId } from '../../lib/ids'
import { cleanNames, weekInTurns } from '../../lib/builder'
import type { TemplateItem, WorkoutTemplate } from '../../types/domain'

async function nextOrder(): Promise<number> {
  const last = await db.templates.orderBy('order').last()
  return (last?.order ?? -1) + 1
}

export async function createTemplate(name = 'Nova ficha'): Promise<string> {
  const id = newId()
  await db.templates.add({ id, name, order: await nextOrder(), items: [] })
  return id
}

export async function saveTemplate(template: WorkoutTemplate): Promise<void> {
  await db.templates.put(template)
}

/** Copy with fresh ids (items and superset groups), placed at the end of the list. */
export async function duplicateTemplate(id: string): Promise<string | undefined> {
  const source = await db.templates.get(id)
  if (!source) return undefined
  const groupMap = new Map<string, string>()
  const items = source.items.map((item) => {
    const copy = { ...item, id: newId() }
    if (item.supersetGroupId) {
      const mapped = groupMap.get(item.supersetGroupId) ?? newId()
      groupMap.set(item.supersetGroupId, mapped)
      copy.supersetGroupId = mapped
    }
    return copy
  })
  const newTemplateId = newId()
  await db.templates.add({
    ...source,
    id: newTemplateId,
    name: `${source.name} (cópia)`,
    order: await nextOrder(),
    items,
  })
  return newTemplateId
}

/** Deletes the template and turns the week days that used it into rest days. */
export async function deleteTemplate(id: string): Promise<void> {
  await db.transaction('rw', db.templates, db.weekPlan, async () => {
    await db.templates.delete(id)
    await db.weekPlan.where('day').above(-1).modify((d) => {
      if (d.templateId === id) d.templateId = null
    })
  })
}

/** Moves a template one position up (-1) or down (+1) and renumbers the order 0..n. */
export async function moveTemplate(id: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.templates, async () => {
    const list = await db.templates.orderBy('order').toArray()
    const index = list.findIndex((t) => t.id === id)
    const target = index + direction
    const a = list[index]
    const b = list[target]
    if (!a || !b) return
    list[index] = b
    list[target] = a
    await db.templates.bulkPut(list.map((t, order) => ({ ...t, order })))
  })
}

/**
 * Saves a change made during a workout into the template ("valer nos próximos treinos").
 * Returns false if the template or the item no longer exists.
 */
export async function updateTemplateItem(
  templateId: string,
  itemId: string,
  patch: Partial<Pick<TemplateItem, 'sets' | 'exerciseId' | 'execSecondsPerSet'>>,
): Promise<boolean> {
  return db.transaction('rw', db.templates, async () => {
    const template = await db.templates.get(templateId)
    if (!template?.items.some((i) => i.id === itemId)) return false
    await db.templates.put({
      ...template,
      items: template.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    })
    return true
  })
}

export async function setWeekDay(day: number, templateId: string | null): Promise<void> {
  await db.weekPlan.put({ day, templateId })
}

/**
 * "Monte seu treino": empty fichas with these names, in turns over the training days.
 * replace = the current fichas leave the list (past workouts keep their own copy, so history stays).
 * Returns the new ids in order.
 */
export async function createFichas(names: readonly string[], trainingDays: readonly number[], replace: boolean): Promise<string[]> {
  return db.transaction('rw', db.templates, db.weekPlan, async () => {
    if (replace) await db.templates.clear()
    const first = replace ? 0 : await nextOrder()
    const templates = cleanNames(names).map((name, i) => ({ id: newId(), name, order: first + i, items: [] }))
    await db.templates.bulkAdd(templates)
    const ids = templates.map((t) => t.id)
    await db.weekPlan.bulkPut(weekInTurns(trainingDays, ids))
    return ids
  })
}
