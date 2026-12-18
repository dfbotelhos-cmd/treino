import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { addSampleWorkout } from '../../test/sampleWorkout'
import { createFichas } from './templates'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('createFichas ("Monte seu treino")', () => {
  it('creates empty fichas in order and puts them in turns over the training days', async () => {
    const ids = await createFichas(['Push', ' Pull ', 'Pernas'], [1, 2, 3, 4, 5, 6], true)
    const templates = await db.templates.orderBy('order').toArray()
    expect(templates.map((t) => [t.name, t.items.length])).toEqual([
      ['Push', 0],
      ['Pull', 0],
      ['Pernas', 0],
    ])
    expect(templates.map((t) => t.id)).toEqual(ids)
    const week = Object.fromEntries((await db.weekPlan.toArray()).map((d) => [d.day, d.templateId]))
    expect(week).toEqual({ 0: null, 1: ids[0], 2: ids[1], 3: ids[2], 4: ids[0], 5: ids[1], 6: ids[2] })
  })

  it('replace: the current fichas leave the list, past workouts stay', async () => {
    await addSampleWorkout(db)
    await db.sessions.put({ id: 's1', status: 'finished', templateId: 'push' } as never)
    await createFichas(['Treino A', 'Treino B'], [1, 3], true)
    expect((await db.templates.toArray()).map((t) => t.name).sort()).toEqual(['Treino A', 'Treino B'])
    expect(await db.sessions.get('s1')).toBeDefined()
  })

  it('keep: the new fichas come after the current ones', async () => {
    await addSampleWorkout(db)
    const before = await db.templates.count()
    const [id] = await createFichas(['Corpo todo'], [2, 4], false)
    expect(await db.templates.count()).toBe(before + 1)
    expect((await db.templates.get(id ?? ''))?.order).toBe(before)
    expect((await db.weekPlan.get(2))?.templateId).toBe(id)
    expect((await db.weekPlan.get(1))?.templateId).toBeNull()
  })
})
