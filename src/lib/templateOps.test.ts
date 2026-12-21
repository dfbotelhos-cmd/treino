import { describe, expect, it } from 'vitest'
import type { TemplateItem } from '../types/domain'
import {
  makeSuperset,
  moveBlock,
  newItemFor,
  normalizeSupersets,
  removeItem,
  swapInsideSuperset,
  toggleExercise,
  unmakeSuperset,
} from './templateOps'
import { seedExercises } from '../db/seed/exercises'

function item(id: string, extra: Partial<TemplateItem> = {}): TemplateItem {
  return {
    id,
    exerciseId: id,
    sets: 3,
    repMin: 8,
    repMax: 12,
    restSec: 120,
    rirMin: 1,
    rirMax: 2,
    lastSetToFailure: false,
    execSecondsPerSet: 40,
    why: 'x',
    notes: '',
    ...extra,
  }
}

const ids = (list: TemplateItem[]) => list.map((i) => i.id)

describe('moveBlock', () => {
  const list = [item('a'), item('b', { supersetGroupId: 'g' }), item('c', { supersetGroupId: 'g' }), item('d')]

  it('moves a single item over a whole superset', () => {
    expect(ids(moveBlock(list, 'a', 1))).toEqual(['b', 'c', 'a', 'd'])
  })

  it('moves the superset as a unit, from either member', () => {
    expect(ids(moveBlock(list, 'c', -1))).toEqual(['b', 'c', 'a', 'd'])
    expect(ids(moveBlock(list, 'b', 1))).toEqual(['a', 'd', 'b', 'c'])
  })

  it('does nothing at the edges', () => {
    expect(ids(moveBlock(list, 'a', -1))).toEqual(['a', 'b', 'c', 'd'])
    expect(ids(moveBlock(list, 'd', 1))).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('makeSuperset / unmakeSuperset', () => {
  it('moves B right after A and uses the shorter rest after the pair', () => {
    const list = [item('a', { restSec: 120 }), item('x'), item('b', { restSec: 90 })]
    const result = makeSuperset(list, 'a', 'b', 'g')
    expect(ids(result)).toEqual(['a', 'b', 'x'])
    expect(result[0]?.supersetGroupId).toBe('g')
    expect(result[1]?.supersetGroupId).toBe('g')
    expect(result[1]?.restSec).toBe(90)
    expect(result[0]?.restSec).toBe(120) // kept for when the pair is undone
  })

  it('refuses items already in a superset', () => {
    const list = [item('a', { supersetGroupId: 'g' }), item('b', { supersetGroupId: 'g' }), item('c')]
    expect(makeSuperset(list, 'a', 'c', 'h')).toEqual(list)
  })

  it('undoing removes the group id from both', () => {
    const list = makeSuperset([item('a'), item('b')], 'a', 'b', 'g')
    expect(unmakeSuperset(list, 'g').every((i) => i.supersetGroupId === undefined)).toBe(true)
  })

  it('swapping inside a superset keeps the round rest on the last position', () => {
    const list = [item('a', { supersetGroupId: 'g', restSec: 120 }), item('b', { supersetGroupId: 'g', restSec: 90 })]
    const swapped = swapInsideSuperset(list, 'g')
    expect(ids(swapped)).toEqual(['b', 'a'])
    expect(swapped[1]?.restSec).toBe(90)
  })
})

describe('normalizeSupersets', () => {
  it('removing one member of a pair turns the other into a normal exercise', () => {
    const list = [item('a', { supersetGroupId: 'g' }), item('b', { supersetGroupId: 'g' })]
    const result = removeItem(list, 'a')
    expect(result).toHaveLength(1)
    expect(result[0]?.supersetGroupId).toBeUndefined()
  })

  it('drops a group id that reappears after another block', () => {
    const list = [
      item('a', { supersetGroupId: 'g' }),
      item('b', { supersetGroupId: 'g' }),
      item('c'),
      item('d', { supersetGroupId: 'g' }),
    ]
    expect(normalizeSupersets(list).map((i) => i.supersetGroupId)).toEqual(['g', 'g', undefined, undefined])
  })
})

describe('toggleExercise', () => {
  const raise = seedExercises.find((e) => e.id === 'elevacao-lateral')
  if (!raise) throw new Error('seed')

  it('puts a new exercise at the end with a usual start', () => {
    const list = toggleExercise([item('a')], raise)
    expect(list.map((i) => i.exerciseId)).toEqual(['a', 'elevacao-lateral'])
    expect(list[1]).toMatchObject({ sets: 3, repMin: 10, repMax: 15 })
  })

  it('a second tap takes it out instead of adding it twice', () => {
    const once = toggleExercise([item('a')], raise)
    expect(toggleExercise(once, raise).map((i) => i.exerciseId)).toEqual(['a'])
  })

  it('in an old ficha with it twice, takes out the last one only', () => {
    const list = [item('x1', { exerciseId: 'elevacao-lateral' }), item('b'), item('x2', { exerciseId: 'elevacao-lateral' })]
    expect(ids(toggleExercise(list, raise))).toEqual(['x1', 'b'])
  })
})

describe('newItemFor', () => {
  it('compound starts at 3×8–12 with 2 min; isolation at 3×10–15 with 1min30', () => {
    const compound = seedExercises.find((e) => e.id === 'supino-reto')
    const isolation = seedExercises.find((e) => e.id === 'elevacao-lateral')
    if (!compound || !isolation) throw new Error('seed')
    expect(newItemFor(compound, 'y')).toMatchObject({ sets: 3, repMin: 8, repMax: 12, restSec: 120 })
    expect(newItemFor(isolation, 'y')).toMatchObject({ repMin: 10, repMax: 15, restSec: 90, execSecondsPerSet: 30 })
  })
})
