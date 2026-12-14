import { describe, expect, it } from 'vitest'
import { shouldStartTour, TOUR_STEPS } from './tour'

describe('tour', () => {
  it('starts once, after the first questions', () => {
    expect(shouldStartTour(undefined)).toBe(false)
    expect(shouldStartTour({ id: 'me', consentVersion: 2 })).toBe(false)
    expect(shouldStartTour({ id: 'me', onboarding: { status: 'skipped', at: 1 } })).toBe(true)
    expect(shouldStartTour({ id: 'me', onboarding: { status: 'done', at: 1 }, tour: { status: 'done', at: 2 } })).toBe(false)
  })

  it('covers every tab of the bottom bar, then help', () => {
    expect(TOUR_STEPS.map((s) => s.path)).toEqual(['/', '/fichas', '/progresso', '/dieta', '/ajustes', '/ajuda'])
  })
})
