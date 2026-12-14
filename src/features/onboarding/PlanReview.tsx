import type { ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { MUSCLE_LABELS, WEEKDAY_SHORT } from '../../lib/labels'
import { weeklyPaceKg } from '../../lib/plan/energy'
import type { GeneratedPlan } from '../../lib/plan/buildPlan'
import { ALLERGEN_LABELS } from '../../lib/plan/foods'
import { estimateTemplateSeconds, formatMinutes } from '../../lib/time'
import type { Exercise, MuscleGroup } from '../../types/domain'
import type { OnboardingAnswers } from '../../types/plan'

interface Props {
  answers: OnboardingAnswers
  plan: GeneratedPlan
  library: readonly Exercise[]
  busy: boolean
  skipLabel: string
  onUse: () => void
  onEdit: () => void
  onSkip: () => void
}

const kg = (n: number) => `${String(n).replace('.', ',')} kg`
const monthYear = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00`))

/** The plan built from the answers, before it replaces anything. */
export function PlanReview({ answers, plan, library, busy, skipLabel, onUse, onEdit, onSkip }: Props) {
  const names = new Map(library.map((e) => [e.id, e.name]))
  const { workout, energy, diet } = plan
  const pace = String(weeklyPaceKg(answers.goal, answers.age)).replace('.', ',')

  return (
    <div className="space-y-4">
      <Card title={`Treino · ${workout.splitLabel}`}>
        <p className="mb-3 text-sm text-zinc-300">{workout.splitWhy}</p>
        <ul className="space-y-2">
          {workout.weekPlan
            .filter((d) => d.templateId)
            .sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7))
            .map((d) => {
              const t = workout.templates.find((x) => x.id === d.templateId)
              if (!t) return null
              return (
                <li key={d.day} className="rounded-xl bg-zinc-800">
                  <details>
                    <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-3 py-2">
                      <span className="w-9 text-sm text-zinc-400">{WEEKDAY_SHORT[d.day]}</span>
                      <span className="flex-1 font-semibold">{t.name}</span>
                      <span className="text-sm text-zinc-400">
                        {t.items.length} exerc. · {formatMinutes(estimateTemplateSeconds(t.items))}
                      </span>
                    </summary>
                    <ol className="space-y-1 px-3 pb-3 text-sm text-zinc-300">
                      {t.items.map((i) => (
                        <li key={i.id}>
                          {names.get(i.exerciseId) ?? i.exerciseId} — {i.sets}×{i.repMin}–{i.repMax}
                          {i.startKg ? ` · começa com ${kg(i.startKg)}` : ''}
                        </li>
                      ))}
                    </ol>
                  </details>
                </li>
              )
            })}
        </ul>
        <p className="mt-3 text-sm text-zinc-400">
          Séries por semana:{' '}
          {Object.entries(workout.weeklySets)
            .map(([m, sets]) => `${MUSCLE_LABELS[m as MuscleGroup].toLowerCase()} ${sets}`)
            .join(' · ')}
        </p>
        {workout.warnings.length > 0 && (
          <ul className="mt-3 space-y-2">
            {workout.warnings.map((w) => (
              <li key={w} className="rounded-xl bg-warn/15 p-3 text-sm text-warn">
                ! {w}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Meta de peso">
        <p className="text-zinc-200">
          {answers.goal === 'maintain'
            ? `Manter perto de ${kg(answers.weightKg)}.`
            : `De ${kg(answers.weightKg)} para ${kg(answers.targetKg)} até ${monthYear(plan.targetDate)} (cerca de ${pace} kg por semana).`}
        </p>
      </Card>

      <Card title="Dieta">
        <dl className="mb-3 grid grid-cols-4 gap-2 text-center">
          <Stat label="kcal" value={energy.kcal.toLocaleString('pt-BR')} />
          <Stat label="proteína" value={`${energy.proteinG} g`} />
          <Stat label="carbo" value={`${energy.carbsG} g`} />
          <Stat label="gordura" value={`${energy.fatG} g`} />
        </dl>
        <details className="mb-3 rounded-xl bg-zinc-800">
          <summary className="min-h-12 cursor-pointer px-3 py-3 text-sm">De onde vêm os números</summary>
          <table className="w-full px-3 text-sm">
            <tbody>
              {energy.lines.map((l) => (
                <tr key={l.label} className="border-t border-zinc-700">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-zinc-300">
                    {l.label}
                    <span className="block text-xs text-zinc-400">{l.how}</span>
                  </th>
                  <td className="px-3 text-right tabular-nums">{l.kcal > 0 && l.label !== 'Metabolismo basal' && l.label !== 'Gasto estimado' ? '+' : ''}{l.kcal.toLocaleString('pt-BR')}</td>
                </tr>
              ))}
              <tr className="border-t border-zinc-700 font-semibold">
                <th scope="row" className="px-3 py-1.5 text-left">Meta diária</th>
                <td className="px-3 text-right tabular-nums">{energy.kcal.toLocaleString('pt-BR')}</td>
              </tr>
            </tbody>
          </table>
        </details>
        {diet.allergies.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Alergias">
            {diet.allergies.map((a) => (
              <li key={a} className="rounded-lg bg-danger/15 px-2 py-1 text-sm font-medium text-danger">
                ⚠ Sem {ALLERGEN_LABELS[a].toLowerCase()}
              </li>
            ))}
          </ul>
        )}
        <ul className="space-y-2">
          {diet.meals.map((m) => (
            <li key={m.id} className="rounded-xl bg-zinc-800 p-3">
              <p className="text-sm text-zinc-400">{m.time}</p>
              <p className="font-semibold">{m.name}</p>
              <p className="mt-1 text-sm text-zinc-300">{m.items.map((i) => i.text).join(' + ')}</p>
              <p className="mt-1 text-sm">
                <strong>{m.kcal.toLocaleString('pt-BR')} kcal</strong>
                <span className="text-zinc-400"> · {m.proteinG} g de proteína</span>
              </p>
            </li>
          ))}
        </ul>
        <ul className="mt-3 space-y-1 text-sm text-zinc-400">
          {diet.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </Card>

      <div className="space-y-2 pb-4">
        <p className="text-sm text-zinc-400">
          Usar o plano troca suas fichas, o plano da semana e a dieta. Os treinos que você já fez continuam no histórico.
        </p>
        <Button variant="primary" className="w-full" disabled={busy} onClick={onUse}>
          Usar este plano
        </Button>
        <Button className="w-full" disabled={busy} onClick={onEdit}>
          Mudar respostas
        </Button>
        <Button variant="ghost" className="w-full text-sm" disabled={busy} onClick={onSkip}>
          {skipLabel}
        </Button>
      </div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-zinc-900 p-4">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-zinc-800 px-1 py-2">
      <dd className="font-bold tabular-nums">{value}</dd>
      <dt className="text-xs text-zinc-400">{label}</dt>
    </div>
  )
}
