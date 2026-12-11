import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { chooseLegacy } from '../../cloud/accountFlow'
import type { LegacySummary } from '../../cloud/legacy'
import { plural } from '../../lib/format'
import { AuthShell } from './AuthShell'

/** Data saved before accounts existed: the person decides if it goes into this account (a shared phone may have someone else's). */
export function LegacyDataScreen({ summary }: { summary: LegacySummary }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const parts = [
    summary.sessions > 0 && plural(summary.sessions, 'treino', 'treinos'),
    summary.bodyWeights > 0 && plural(summary.bodyWeights, 'pesagem', 'pesagens'),
    summary.dietDays > 0 && `${plural(summary.dietDays, 'dia', 'dias')} de dieta`,
  ].filter(Boolean)

  async function choose(take: boolean) {
    setBusy(true)
    setError('')
    try {
      await chooseLegacy(take)
    } catch {
      setError('Não deu para copiar os dados. Tente de novo.')
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Dados deste aparelho" subtitle="Encontramos dados salvos aqui antes de você entrar na conta.">
      <p className="rounded-xl bg-zinc-900 p-3 text-lg font-semibold">{parts.join(' · ')}</p>
      <p className="mt-3 text-sm text-zinc-300">
        Levando para a sua conta, eles vão para a nuvem junto com suas fichas e ajustes. Se este celular é de outra
        pessoa, comece do zero: os dados dela continuam aqui, intactos.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          ⚠ {error}
        </p>
      )}
      <Button variant="primary" className="mt-5 w-full" disabled={busy} onClick={() => void choose(true)}>
        Levar para minha conta
      </Button>
      <Button variant="secondary" className="mt-2 w-full" disabled={busy} onClick={() => void choose(false)}>
        Começar do zero
      </Button>
    </AuthShell>
  )
}
