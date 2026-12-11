import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { useWorkoutStore } from '../../store/workoutStore'
import { useWakeLock } from '../../platform/useWakeLock'
import { WorkoutScreen } from './WorkoutScreen'

/** Full-screen gym mode (no bottom bar). Resumes the session in progress after the app was closed. */
export function WorkoutPage() {
  const session = useWorkoutStore((s) => s.session)
  const loaded = useWorkoutStore((s) => s.loaded)
  const load = useWorkoutStore((s) => s.load)

  useEffect(() => {
    if (!loaded) void load()
  }, [loaded, load])
  useWakeLock(Boolean(session))

  return (
    <div className="mx-auto min-h-full max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {!loaded ? (
        <p className="text-zinc-400">Carregando…</p>
      ) : session ? (
        <WorkoutScreen session={session} />
      ) : (
        <Navigate to="/" replace />
      )}
    </div>
  )
}
