import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../../components/ui/Button'
import { PageHeader } from '../../../components/ui/PageHeader'
import { db } from '../../../db/db'
import { useTemplates, useWeekPlan } from '../../../db/hooks'
import { createFichas } from '../../../db/repos/templates'
import {
  checkNames,
  checkTrainingDays,
  cleanNames,
  namesWithoutDay,
  presetForDays,
  SPLIT_PRESETS,
  weekInTurns,
  withVersions,
  type Versions,
} from '../../../lib/builder'
import { WEEKDAY_LABELS, WEEKDAY_SHORT } from '../../../lib/labels'
import { Chip } from '../../onboarding/Chips'
import { SplitPicker, type SplitChoice } from './SplitPicker'

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

/** "Monte seu treino": training days, how to split them, and the fichas (empty) to fill with exercises. */
export function BuildWorkoutPage() {
  const templates = useTemplates()
  const week = useWeekPlan()
  const answers = useLiveQuery(async () => (await db.profile.get('me'))?.answers ?? null, [])
  if (!templates || !week || answers === undefined) return <PageHeader title="Monte seu treino" subtitle="Carregando…" />

  // The days answered in the first questions; else the days that already have a ficha; else Mon, Wed, Fri.
  const weekDays = week.filter((d) => d.templateId).map((d) => d.day)
  const initialDays = answers?.days ?? (weekDays.length ? weekDays : [1, 3, 5])
  return <BuildForm initialDays={initialDays} currentCount={templates.length} />
}

function BuildForm({ initialDays, currentCount }: { initialDays: number[]; currentCount: number }) {
  const navigate = useNavigate()
  const [days, setDays] = useState(initialDays)
  const [choice, setChoice] = useState<SplitChoice>(() => presetForDays(initialDays.length))
  const [customNames, setCustomNames] = useState<string[]>(['Treino A', 'Treino B'])
  const [versions, setVersions] = useState<Versions>(1)
  const [replace, setReplace] = useState(true)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)

  const baseNames = choice === 'custom' ? cleanNames(customNames) : (SPLIT_PRESETS.find((p) => p.id === choice)?.names ?? [])
  const names = withVersions(baseNames, versions)
  const problem = checkTrainingDays(days) ?? checkNames(names)
  const preview = weekInTurns(days, names)
  const withoutDay = namesWithoutDay(days.length, names)
  const twoNames = withVersions(baseNames.slice(0, 1), 2)

  function pick(next: SplitChoice) {
    // "Do meu jeito" starts from the names on screen, to change them.
    if (next === 'custom' && choice !== 'custom') setCustomNames(baseNames.length ? baseNames : ['Treino A'])
    setChoice(next)
  }

  async function create() {
    setTried(true)
    if (problem) return
    setBusy(true)
    const ids = await createFichas(names, days, replace || currentCount === 0)
    void navigate(`/fichas/${ids[0]}?montar=${ids.join(',')}`, { replace: true })
  }

  return (
    <>
      <Link to="/fichas" className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-accent">
        ← Fichas
      </Link>
      <PageHeader title="Monte seu treino" subtitle="Você escolhe tudo: os dias, as fichas e os exercícios." />

      <Step title="1. Em quais dias você treina?">
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Dias de treino">
          {WEEK_ORDER.map((day) => (
            <Chip
              key={day}
              selected={days.includes(day)}
              onClick={() => setDays((d) => (d.includes(day) ? d.filter((x) => x !== day) : [...d, day].sort((a, b) => a - b)))}
            >
              <span className="block text-center">{WEEKDAY_SHORT[day]}</span>
            </Chip>
          ))}
        </div>
      </Step>

      <Step title="2. Como dividir os treinos?">
        <SplitPicker
          choice={choice}
          customNames={customNames}
          trainingDays={days.length}
          onChoice={pick}
          onCustomNames={setCustomNames}
        />
      </Step>

      <Step title="3. Uma ou duas versões de cada treino?">
        <div role="radiogroup" aria-label="Versões de cada treino" className="grid gap-2">
          <Choice checked={versions === 1} onClick={() => setVersions(1)}>
            <span className="block font-semibold">Uma versão</span>
            <span className="block text-sm text-zinc-400">
              {baseNames[0] ?? 'Cada treino'} tem sempre os mesmos exercícios.
            </span>
          </Choice>
          <Choice checked={versions === 2} onClick={() => setVersions(2)}>
            <span className="block font-semibold">Duas versões (A e B)</span>
            <span className="block text-sm text-zinc-400">
              {twoNames.length === 2 ? `${twoNames[0]} e ${twoNames[1]}` : 'Versão A e versão B'}, com exercícios
              diferentes, uma depois da outra. São {baseNames.length * 2} fichas.
            </span>
          </Choice>
        </div>
      </Step>

      <Step title="4. Sua semana">
        <ul className="divide-y divide-zinc-800 rounded-2xl bg-zinc-900">
          {WEEK_ORDER.map((day) => {
            const name = preview.find((d) => d.day === day)?.templateId
            return (
              <li key={day} className="flex min-h-12 items-center gap-3 px-4">
                <span className="w-20 shrink-0 text-zinc-400">{WEEKDAY_LABELS[day]}</span>
                <span className={name ? 'font-semibold' : 'text-zinc-500'}>{name ?? 'Descanso'}</span>
              </li>
            )
          })}
        </ul>
        {withoutDay.length > 0 && (
          <p className="mt-2 rounded-xl bg-zinc-900 p-3 text-sm text-zinc-200">
            {withoutDay.length === 1 ? `${withoutDay[0]} fica` : `${listText(withoutDay)} ficam`} sem dia fixo: com{' '}
            {days.length} {days.length === 1 ? 'dia' : 'dias'} de treino, cabem {days.length}{' '}
            {days.length === 1 ? 'ficha' : 'fichas'} na semana. Para fazer uma delas, toque em "Treinar outra ficha" em
            Hoje.
          </p>
        )}
        <p className="mt-2 text-sm text-zinc-400">Depois dá para trocar a ficha de cada dia em Fichas → Semana.</p>
      </Step>

      {currentCount > 0 && (
        <Step title="Suas fichas atuais">
          <div role="radiogroup" aria-label="Fichas atuais" className="grid gap-2">
            <Choice checked={replace} onClick={() => setReplace(true)}>
              {currentCount === 1 ? 'Trocar a ficha atual por estas' : `Trocar as ${currentCount} fichas atuais por estas`}
            </Choice>
            <Choice checked={!replace} onClick={() => setReplace(false)}>
              {currentCount === 1 ? 'Manter a atual e adicionar estas' : 'Manter as atuais e adicionar estas'}
            </Choice>
          </div>
          <p className="mt-2 text-sm text-zinc-400">Os treinos que você já fez continuam no histórico.</p>
        </Step>
      )}

      {tried && problem && (
        <p role="alert" className="mb-3 text-danger">
          {problem}
        </p>
      )}
      <Button variant="primary" className="mb-2 w-full" disabled={busy} onClick={() => void create()}>
        Criar {names.length === 1 ? 'a ficha' : `as ${names.length} fichas`}
      </Button>
      <p className="mb-6 text-center text-sm text-zinc-400">Em seguida você escolhe os exercícios de cada uma.</p>
    </>
  )
}

/** "Push B, Pull B e Pernas B". */
function listText(names: readonly string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Choice({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className={`min-h-12 rounded-xl px-4 py-3 text-left ${checked ? 'bg-accent/15 ring-2 ring-accent' : 'bg-zinc-900'}`}
    >
      {children}
    </button>
  )
}
