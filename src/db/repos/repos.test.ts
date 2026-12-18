import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { createTemplate, deleteTemplate, duplicateTemplate, moveTemplate } from './templates'
import { removeExercise, saveExercise } from './exercises'
import { addSampleWorkout } from '../../test/sampleWorkout'

beforeEach(async () => {
  await db.delete()
  await db.open()
  await addSampleWorkout(db)
})

describe('template repo', () => {
  it('duplicate gives new item and superset ids, keeping the pairing', async () => {
    const id = await duplicateTemplate('pull')
    const copy = await db.templates.get(id ?? '')
    const original = await db.templates.get('pull')
    expect(copy?.name).toBe('Pull (cópia)')
    expect(copy?.items).toHaveLength(original?.items.length ?? -1)
    expect(copy?.items.some((i) => original?.items.some((o) => o.id === i.id))).toBe(false)
    const groups = copy?.items.map((i) => i.supersetGroupId).filter(Boolean)
    expect(groups).toHaveLength(2)
    expect(groups?.[0]).toBe(groups?.[1])
    expect(groups?.[0]).not.toBe('pull-ss1')
  })

  it('delete turns its week days into rest days', async () => {
    await deleteTemplate('push')
    expect((await db.weekPlan.get(1))?.templateId).toBeNull()
    expect((await db.weekPlan.get(4))?.templateId).toBeNull()
    expect((await db.weekPlan.get(2))?.templateId).toBe('pull')
  })

  it('move reorders and renumbers', async () => {
    await moveTemplate('pull', -1)
    const names = (await db.templates.orderBy('order').toArray()).map((t) => t.name)
    expect(names.slice(0, 2)).toEqual(['Pull', 'Push'])
    const id = await createTemplate()
    expect((await db.templates.get(id))?.order).toBe(5)
  })
})

describe('exercise repo', () => {
  it('substitute links stay symmetric when added and removed', async () => {
    const lat = await db.exercises.get('elevacao-lateral')
    if (!lat) throw new Error('seed')
    await saveExercise({ ...lat, substituteIds: ['elevacao-lateral-cabo'] })
    expect((await db.exercises.get('elevacao-lateral-cabo'))?.substituteIds).toContain('elevacao-lateral')
    await saveExercise({ ...lat, substituteIds: [] })
    expect((await db.exercises.get('elevacao-lateral-cabo'))?.substituteIds).not.toContain('elevacao-lateral')
  })

  it('cannot remove an exercise used in a template', async () => {
    const result = await removeExercise('supino-reto')
    expect(result).toEqual({ status: 'inUse', templateNames: ['Push'] })
  })

  it('unused exercise is deleted and unlinked from substitutes', async () => {
    expect(await removeExercise('rosca-direta')).toEqual({ status: 'deleted' })
    expect(await db.exercises.get('rosca-direta')).toBeUndefined()
    expect((await db.exercises.get('rosca-scott'))?.substituteIds).not.toContain('rosca-direta')
  })
})
