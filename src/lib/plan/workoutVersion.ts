import type { Profile } from '../../types/domain'

/**
 * Version of the workout builder. Raise it when the same answers would now give better fichas, so people
 * whose fichas came from an older builder are offered to build them again (fichas are saved once and an
 * app update doesn't touch them).
 * 1: the time chosen was only a ceiling. 2: every session fills the time range chosen.
 * 3: when equipment or pain leave few exercises, longer rests (up to 3 min) still fill the range.
 */
export const WORKOUT_VERSION = 3

/** Fichas built from the first questions by an older builder, and the offer not answered yet. */
export function offerWorkoutRebuild(profile: Pick<Profile, 'onboarding' | 'answers' | 'workoutVersion'> | undefined): boolean {
  return profile?.onboarding?.status === 'done' && !!profile.answers && (profile.workoutVersion ?? 1) < WORKOUT_VERSION
}
