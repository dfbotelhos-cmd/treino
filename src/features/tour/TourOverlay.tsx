import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { db } from '../../db/db'
import { saveTour } from '../../db/repos/tour'
import { shouldStartTour, TOUR_STEPS } from '../../lib/tour'
import { nextTourStep, startTour, stopTour, useTour } from './tourStore'

/**
 * The assistant presents each tab, once per account, right after the first questions.
 * The bottom bar stays visible (and the tab being shown is highlighted there).
 */
export function TourOverlay() {
  const step = useTour((s) => s.step)
  const started = useTour((s) => s.started)
  const profile = useLiveQuery(() => db.profile.get('me'))
  const navigate = useNavigate()

  useEffect(() => {
    if (started || !shouldStartTour(profile)) return
    startTour()
    void navigate(TOUR_STEPS[0]?.path ?? '/')
  }, [started, profile, navigate])

  const current = step === null ? undefined : TOUR_STEPS[step]
  if (step === null || !current) return null
  const last = step === TOUR_STEPS.length - 1

  const onSkip = () => {
    stopTour()
    void saveTour('skipped')
  }
  const onNext = () => {
    const next = nextTourStep()
    if (next === null) {
      void saveTour('done')
      void navigate('/')
    } else {
      void navigate(TOUR_STEPS[next]?.path ?? '/')
    }
  }

  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex items-end bg-zinc-950/50">
      <section
        key={step}
        role="dialog"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className="mx-auto mb-3 w-full max-w-xl px-4"
      >
        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-xl">
          <p className="text-xs font-semibold tracking-widest text-accent uppercase">
            Assistente · {step + 1} de {TOUR_STEPS.length}
          </p>
          {step === 0 && <p className="mt-2 text-zinc-300">Vou te mostrar cada parte do app. Leva 1 minuto.</p>}
          <h2 id="tour-title" className="mt-2 text-xl font-bold">
            {current.title}
          </h2>
          <p id="tour-text" className="mt-1 text-zinc-200">
            {current.text}
          </p>
          <div className="mt-4 flex gap-2">
            <Button variant="ghost" onClick={onSkip}>
              Pular tour
            </Button>
            {/* Focus moves to each new step, so screen readers read it. */}
            <Button variant="primary" className="flex-1" autoFocus onClick={onNext}>
              {last ? 'Começar a usar' : 'Próximo'}
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
