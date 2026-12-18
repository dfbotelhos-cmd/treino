import { describe, expect, it } from 'vitest'
import { hasErrors, validateExercise, validateItem, validateTemplate } from './validation'
import { sampleTemplates } from '../test/sampleWorkout'
import { seedExercises } from '../db/seed/exercises'

const push = sampleTemplates[0]
if (!push) throw new Error('seed')
const first = push.items[0]
if (!first) throw new Error('seed')

describe('validation', () => {
  it('all seed templates are valid', () => {
    for (const t of sampleTemplates) expect(hasErrors(validateTemplate(t)), t.id).toBe(false)
  })

  it('"por quê" is optional: people build their own fichas', () => {
    expect(validateItem({ ...first, why: '' })).toEqual([])
  })

  it('rep range must be ordered', () => {
    expect(validateItem({ ...first, repMin: 13, repMax: 12 })).toHaveLength(1)
  })

  it('template errors are keyed by item id', () => {
    const errors = validateTemplate({ ...push, name: '', items: [{ ...first, repMin: 0 }] })
    expect(errors.name).toBeDefined()
    expect(errors.items[first.id]).toHaveLength(1)
  })

  it('exercise: primary cannot also be secondary', () => {
    const e = seedExercises[0]
    if (!e) throw new Error('seed')
    expect(validateExercise({ ...e, secondaryMuscles: [e.primaryMuscle] })).toHaveLength(1)
  })
})
