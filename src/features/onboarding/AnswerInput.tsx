import { useId, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import type { Exercise } from '../../types/domain'
import { Chip, ChipGroup } from './Chips'
import {
  checkDays,
  checkNumber,
  dayLabel,
  exerciseChoices,
  foodChoices,
  loadLifts,
  parseNumber,
  WEEK_ORDER,
  type Draft,
  type Question,
} from './questions'

const toggle = <T,>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

interface Props {
  question: Question
  draft: Draft
  library: readonly Exercise[]
  onAnswer: (patch: Draft) => void
}

/** The answer area under the bot's question: number, options, chips or loads. */
export function AnswerInput({ question: q, draft, library, onAnswer }: Props) {
  switch (q.kind) {
    case 'number':
      return <NumberAnswer key={q.id} question={q} draft={draft} onAnswer={onAnswer} />
    case 'choice':
      return (
        <div className="grid gap-2">
          {q.options.map((o) => (
            <Button key={String(o.value)} className="justify-start text-left" onClick={() => onAnswer({ [q.field]: o.value })}>
              {o.label}
            </Button>
          ))}
        </div>
      )
    case 'multi':
      return <MultiAnswer key={q.id} question={q} draft={draft} onAnswer={onAnswer} />
    case 'days':
      return <DaysAnswer draft={draft} onAnswer={onAnswer} />
    case 'exercises':
      return (
        <PickMany
          key={q.id}
          initial={draft[q.field] ?? []}
          groups={exerciseChoices(library, draft, q.field).map((g) => ({ label: g.label, items: g.exercises.map((e) => ({ id: e.id, label: e.name })) }))}
          danger={q.field === 'avoidExerciseIds'}
          emptyLabel="Nenhum em especial"
          onDone={(ids) => onAnswer({ [q.field]: ids })}
        />
      )
    case 'foods':
      return (
        <PickMany
          key={q.id}
          initial={draft[q.field] ?? []}
          groups={foodChoices(draft, q.field).map((g) => ({ label: g.label, items: g.foods.map((f) => ({ id: f.id, label: f.name })) }))}
          danger={q.field === 'dislikedFoodIds'}
          emptyLabel="Nenhum"
          onDone={(ids) => onAnswer({ [q.field]: ids })}
        />
      )
    case 'loads':
      return <LoadsAnswer draft={draft} lifts={loadLifts(library, draft)} onAnswer={onAnswer} />
  }
}

function NumberAnswer({ question: q, draft, onAnswer }: { question: Extract<Question, { kind: 'number' }>; draft: Draft; onAnswer: Props['onAnswer'] }) {
  const id = useId()
  const current = draft[q.field]
  const [text, setText] = useState(current === undefined ? '' : String(current).replace('.', ','))
  const [error, setError] = useState<string | null>(null)
  function submit(e: FormEvent) {
    e.preventDefault()
    const value = parseNumber(text)
    const problem = checkNumber(q, value, draft)
    setError(problem)
    if (!problem && value !== null) onAnswer({ [q.field]: value })
  }
  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="sr-only">
        Resposta em {q.unit}
      </label>
      <div className="flex gap-2">
        <div className="flex min-h-12 flex-1 items-center rounded-xl bg-zinc-800 pr-3">
          <input
            id={id}
            type="text"
            inputMode={q.decimals ? 'decimal' : 'numeric'}
            autoComplete="off"
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="min-h-12 w-full min-w-0 bg-transparent px-3 text-lg"
          />
          <span className="text-zinc-400">{q.unit}</span>
        </div>
        <Button type="submit" variant="primary">
          Enviar
        </Button>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  )
}

function MultiAnswer({ question: q, draft, onAnswer }: { question: Extract<Question, { kind: 'multi' }>; draft: Draft; onAnswer: Props['onAnswer'] }) {
  const [values, setValues] = useState<string[]>([...(draft[q.field] ?? [])])
  const danger = q.field === 'allergies'
  return (
    <div>
      <ChipGroup>
        {q.allLabel && (
          <Chip selected={values.length === q.options.length} onClick={() => setValues(q.options.map((o) => o.value))}>
            {q.allLabel}
          </Chip>
        )}
        {q.options.map((o) => (
          <Chip key={o.value} danger={danger} selected={values.includes(o.value)} onClick={() => setValues((v) => toggle(v, o.value))}>
            {o.label}
          </Chip>
        ))}
      </ChipGroup>
      <div className="grid grid-cols-2 gap-2">
        {q.noneLabel && <Button onClick={() => onAnswer({ [q.field]: [] })}>{q.noneLabel}</Button>}
        <Button
          variant="primary"
          className={q.noneLabel ? '' : 'col-span-2'}
          disabled={!values.length}
          onClick={() => onAnswer({ [q.field]: values })}
        >
          Continuar
        </Button>
      </div>
    </div>
  )
}

function DaysAnswer({ draft, onAnswer }: { draft: Draft; onAnswer: Props['onAnswer'] }) {
  const [days, setDays] = useState<number[]>(draft.days ?? [])
  const [error, setError] = useState<string | null>(null)
  return (
    <div>
      <div className="mb-3 grid grid-cols-7 gap-1" role="group" aria-label="Dias de treino">
        {WEEK_ORDER.map((day) => (
          <Chip key={day} selected={days.includes(day)} onClick={() => setDays((d) => toggle(d, day))}>
            <span className="block text-center">{dayLabel(day)}</span>
          </Chip>
        ))}
      </div>
      {error && (
        <p role="alert" className="mb-2 text-sm text-danger">
          {error}
        </p>
      )}
      <Button
        variant="primary"
        className="w-full"
        onClick={() => {
          const problem = checkDays(days)
          setError(problem)
          if (!problem) onAnswer({ days: [...days].sort((a, b) => a - b) })
        }}
      >
        Continuar ({days.length} {days.length === 1 ? 'dia' : 'dias'})
      </Button>
    </div>
  )
}

interface PickGroup {
  label: string
  items: { id: string; label: string }[]
}

function PickMany(props: { initial: string[]; groups: PickGroup[]; danger: boolean; emptyLabel: string; onDone: (ids: string[]) => void }) {
  const [ids, setIds] = useState<string[]>(props.initial)
  return (
    <div>
      {props.groups.map((g) => (
        <ChipGroup key={g.label} label={g.label}>
          {g.items.map((item) => (
            <Chip key={item.id} danger={props.danger} selected={ids.includes(item.id)} onClick={() => setIds((v) => toggle(v, item.id))}>
              {item.label}
            </Chip>
          ))}
        </ChipGroup>
      ))}
      <div className="sticky bottom-0 grid grid-cols-2 gap-2 bg-zinc-950 py-2">
        <Button onClick={() => props.onDone([])}>{props.emptyLabel}</Button>
        <Button variant="primary" disabled={!ids.length} onClick={() => props.onDone(ids)}>
          Continuar{ids.length ? ` (${ids.length})` : ''}
        </Button>
      </div>
    </div>
  )
}

function LoadsAnswer({ draft, lifts, onAnswer }: { draft: Draft; lifts: Exercise[]; onAnswer: Props['onAnswer'] }) {
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(lifts.map((e) => [e.id, draft.loads?.[e.id] ? String(draft.loads[e.id]).replace('.', ',') : ''])),
  )
  const [error, setError] = useState<string | null>(null)
  function submit() {
    const loads: Record<string, number> = {}
    for (const [id, text] of Object.entries(texts)) {
      if (!text.trim()) continue
      const kg = parseNumber(text)
      if (kg === null || kg <= 0 || kg > 500) {
        setError('Use só números, em kg (ex.: 40 ou 42,5).')
        return
      }
      loads[id] = kg
    }
    onAnswer({ loads })
  }
  return (
    <div>
      <div className="mb-3 space-y-2">
        {lifts.map((e) => (
          <label key={e.id} className="flex min-h-12 items-center gap-3 rounded-xl bg-zinc-800 px-3">
            <span className="flex-1 text-sm">{e.name}</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={texts[e.id] ?? ''}
              onChange={(ev) => setTexts((t) => ({ ...t, [e.id]: ev.target.value }))}
              className="min-h-10 w-20 rounded-lg bg-zinc-900 px-2 text-right"
              aria-label={`${e.name} em kg`}
            />
            <span className="text-sm text-zinc-400">kg</span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mb-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => onAnswer({ loads: {} })}>Não sei agora</Button>
        <Button variant="primary" onClick={submit}>
          Continuar
        </Button>
      </div>
    </div>
  )
}
