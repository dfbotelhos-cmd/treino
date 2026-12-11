import { Button } from '../../components/ui/Button'
import { applyDeload, cancelDeload } from '../../db/repos/settings'
import type { DeloadStatus } from '../../lib/deload'

interface Props {
  status: DeloadStatus
  /** In Ajustes the card also shows the cycle when no deload is due, with "apply now". */
  showWhenNone?: boolean
}

/** Deload reminder: due → button to apply it this week; active → can be cancelled. */
export function DeloadCard({ status, showWhenNone = false }: Props) {
  if (status.state === 'active') {
    return (
      <section aria-label="Deload" className="mb-4 rounded-2xl bg-zinc-900 p-4 ring-1 ring-accent/40">
        <p className="text-lg font-semibold text-accent">Semana de deload ativa</p>
        <p className="mt-1 text-zinc-300">
          Os treinos começados nesta semana têm metade das séries, com a mesma carga e longe da falha.
        </p>
        <Button variant="ghost" className="mt-2 -ml-4" onClick={() => void cancelDeload()}>
          Cancelar deload
        </Button>
      </section>
    )
  }

  if (status.state === 'due') {
    return (
      <section aria-label="Deload" className="mb-4 rounded-2xl bg-zinc-900 p-4 ring-1 ring-warn/50">
        <p className="text-lg font-semibold text-warn">Semana {status.week}: hora do deload</p>
        <p className="mt-1 text-zinc-300">
          Você treinou {status.everyWeeks} semanas seguidas. Nesta semana, metade das séries com a mesma carga deixa
          articulações e tendões recuperarem, e você volta mais forte.
        </p>
        <Button variant="primary" className="mt-3 w-full" onClick={() => void applyDeload()}>
          Aplicar deload nesta semana
        </Button>
      </section>
    )
  }

  if (!showWhenNone) return null
  return (
    <section aria-label="Deload">
      <p className="text-zinc-300">
        {status.week === 0
          ? 'O ciclo começa no primeiro treino finalizado.'
          : `Agora: semana ${status.week} de ${status.everyWeeks} do ciclo.`}
      </p>
      <Button className="mt-2 w-full" onClick={() => void applyDeload()}>
        Fazer deload nesta semana
      </Button>
    </section>
  )
}
