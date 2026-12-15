import { describe, expect, it } from 'vitest'
import { sampleAnswers } from '../../test/answers'
import { offerWorkoutRebuild, WORKOUT_VERSION } from './workoutVersion'

describe('offerWorkoutRebuild', () => {
  const done = { status: 'done' as const, at: 1 }

  it('offers new fichas to plans built before the current builder', () => {
    expect(offerWorkoutRebuild({ onboarding: done, answers: sampleAnswers() })).toBe(true)
    expect(offerWorkoutRebuild({ onboarding: done, answers: sampleAnswers(), workoutVersion: WORKOUT_VERSION - 1 })).toBe(true)
  })

  it('stays quiet once rebuilt or declined, without answers, or when the questions were skipped', () => {
    expect(offerWorkoutRebuild({ onboarding: done, answers: sampleAnswers(), workoutVersion: WORKOUT_VERSION })).toBe(false)
    expect(offerWorkoutRebuild({ onboarding: done })).toBe(false)
    expect(offerWorkoutRebuild({ onboarding: { status: 'skipped', at: 1 }, answers: sampleAnswers() })).toBe(false)
    expect(offerWorkoutRebuild(undefined)).toBe(false)
  })
})
