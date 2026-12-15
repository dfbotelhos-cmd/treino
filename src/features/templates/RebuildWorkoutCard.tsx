import { useId, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { db } from '../../db/db'
import { declineWorkoutRebuild, rebuildWorkout } from '../../db/repos/plan'
import { sessionTimeLabel } from '../../lib/plan/sessionTime'
import { offerWorkoutRebuild } from '../../lib/plan/workoutVersion'

/**
 * Fichas are saved once, when the first questions end: an app update doesn't change them. When the
 * builder gets better, this offers new fichas from the same answers (Fichas and Hoje).
 */
export function RebuildWorkoutCard() {
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const titleId = useId()
  if (!offerWorkoutRebuild(profile) || !profile?.answers) return null

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby={titleId} className="mb-4 rounded-2xl bg-accent/10 p-4">
      <h2 id={titleId} className="mb-2 text-lg font-semibold">
        Fichas novas com o tempo certo
      </h2>
      <p className="mb-3 text-zinc-200">
        O montador de treino foi corrigido: agora cada treino fica dentro da faixa de tempo que você escolheu (
        {sessionTimeLabel(profile.answers.minutesPerWorkout)}). Suas fichas foram montadas antes da correção.
      </p>
      {confirming ? (
        <>
          <p className="mb-3 text-warn">
            ! Isso troca todas as fichas pelas novas, montadas com as mesmas respostas. Mudanças que você fez à mão nas
            fichas se perdem. Histórico, dieta e peso continuam iguais.
          </p>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={busy} onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
            <Button variant="primary" className="flex-1" disabled={busy} onClick={() => void run(rebuildWorkout)}>
              {busy ? 'Montando…' : 'Trocar as fichas'}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-2">
            <Button className="flex-1" disabled={busy} onClick={() => void run(declineWorkoutRebuild)}>
              Agora não
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => setConfirming(true)}>
              Montar fichas novas
            </Button>
          </div>
          <p className="mt-2 text-sm text-zinc-400">Dá para montar depois em Ajustes → Refazer perguntas.</p>
        </>
      )}
    </section>
  )
}
