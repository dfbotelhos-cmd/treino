import { useId, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Chip } from './Chips'
import { checkDays, checkNumber, dayLabel, parseNumber, WEEK_ORDER, type Draft, type Question } from './questions'

const toggle = <T,>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

interface Props {
  question: Question
  draft: Draft
  onAnswer: (patch: Draft) => void
}

/** The answer area under the bot's question: a number, options or weekdays. */
export function AnswerInput({ question: q, draft, onAnswer }: Props) {
  switch (q.kind) {
    case 'number':
      return <NumberAnswer key={q.id} question={q} draft={draft} onAnswer={onAnswer} />
    case 'choice':
      return (
        <div className="grid gap-2">
          {q.options.map((o) => {
            // Refazer perguntas: the saved answer is marked, one tap keeps it.
            const current = draft[q.field] === o.value
            return (
              <Button
                key={o.value}
                aria-pressed={current}
                className={`justify-start text-left ${current ? 'ring-2 ring-accent' : ''}`}
                onClick={() => onAnswer({ [q.field]: o.value })}
              >
                {o.label}
                {current && <span className="ml-auto pl-2 text-accent">✓</span>}
              </Button>
            )
          })}
        </div>
      )
    case 'days':
      return <DaysAnswer draft={draft} onAnswer={onAnswer} />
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
