import { create } from 'zustand'
import { TOUR_STEPS } from '../../lib/tour'

interface TourState {
  /** Step on screen; null = no tour. */
  step: number | null
  /** Started in this app session: never starts by itself twice (the profile may take a moment to update). */
  started: boolean
}

export const useTour = create<TourState>(() => ({ step: null, started: false }))

export function startTour(): void {
  useTour.setState({ step: 0, started: true })
}

/** Goes to the next step; returns it, or null when the tour is over. */
export function nextTourStep(): number | null {
  const { step } = useTour.getState()
  const next = step === null || step + 1 >= TOUR_STEPS.length ? null : step + 1
  useTour.setState({ step: next })
  return next
}

export function stopTour(): void {
  useTour.setState({ step: null })
}
