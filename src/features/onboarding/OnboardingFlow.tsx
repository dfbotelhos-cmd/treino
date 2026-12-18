import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { db } from '../../db/db'
import { saveAnswers } from '../../db/repos/plan'
import { AnswerInput } from './AnswerInput'
import { AnswersReview } from './AnswersReview'
import { answerText } from './answerText'
import { clearDraft, readDraft, writeDraft } from './draft'
import { activeQuestions, completeAnswers, firstPending, type Draft } from './questions'

/** intro → one question at a time (a number is its position) → summary; "answers" lists them all to change one. */
type Step = 'intro' | 'answers' | 'review' | number

interface Props {
  storageKey: string
  /** Answers to start from when nothing is in progress (e.g. "Refazer perguntas"). */
  initial?: Draft
  skipLabel: string
  onDone: () => void
  onSkip: () => void | Promise<void>
}

/** The first-run bot: scripted questions (works offline), then a summary to save. No workout is built here. */
export function OnboardingFlow({ storageKey, initial, skipLabel, onDone, onSkip }: Props) {
  const templateCount = useLiveQuery(() => db.templates.count(), [])
  const [stored] = useState(() => readDraft(storageKey))
  const [draft, setDraft] = useState<Draft>(() => stored ?? initial ?? {})
  // In progress → where it stopped; saved answers (Refazer perguntas) → question 1, with them filled in; else the greeting.
  const [step, setStep] = useState<Step>(() => {
    if (stored && Object.keys(stored).length) return resume(stored)
    return initial ? 0 : 'intro'
  })
  // Changing one answer from the list goes back to the summary; otherwise the questions go in order.
  const [editingOne, setEditingOne] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const currentRef = useRef<HTMLDivElement>(null)

  const questions = activeQuestions(draft)
  const answers = useMemo(() => completeAnswers(draft), [draft])

  const loaded = templateCount !== undefined
  useEffect(() => {
    // Keeps the question being answered in view as the chat grows (missing in test DOMs).
    currentRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
  }, [step, loaded])

  if (templateCount === undefined) return <p className="text-zinc-400">Carregando…</p>

  function answer(patch: Draft) {
    const next = { ...draft, ...patch }
    setDraft(next)
    writeDraft(storageKey, next)
    const current = typeof step === 'number' ? questions[step]?.id : undefined
    const nextQuestions = activeQuestions(next)
    const after = nextQuestions.findIndex((q) => q.id === current) + 1
    setStep(!editingOne && after > 0 && after < nextQuestions.length ? after : resume(next))
  }

  async function save() {
    if (!answers) return
    setBusy(true)
    setError(null)
    try {
      await saveAnswers(answers)
      clearDraft(storageKey)
      onDone()
    } catch {
      setError('Não foi possível salvar as respostas. Tente de novo.')
      setBusy(false)
    }
  }

  async function skip() {
    setBusy(true)
    clearDraft(storageKey)
    await onSkip()
  }

  if (step === 'intro') {
    return (
      <div className="space-y-4">
        <BotBubble>
          Oi! Vou fazer umas perguntas rápidas (1 minuto) sobre você e o seu treino. Depois você monta as suas fichas do
          seu jeito.
        </BotBubble>
        <BotBubble>Pode responder sem internet. Dá para mudar tudo depois em Ajustes.</BotBubble>
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            setEditingOne(false)
            setStep(resume(draft))
          }}
        >
          Começar
        </Button>
        <Button variant="ghost" className="w-full text-sm" disabled={busy} onClick={() => void skip()}>
          {skipLabel}
        </Button>
      </div>
    )
  }

  if (step === 'review' && answers) {
    return (
      <div>
        <BotBubble>Pronto! Confira as suas respostas.</BotBubble>
        <div className="mt-4">
          <AnswersReview
            answers={answers}
            hasTemplates={templateCount > 0}
            busy={busy}
            skipLabel={skipLabel}
            onSave={() => void save()}
            onEdit={() => setStep('answers')}
            onSkip={() => void skip()}
          />
        </div>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </div>
    )
  }

  const index = typeof step === 'number' ? step : questions.length
  const shown = step === 'answers' ? questions : questions.slice(0, index)
  const question = typeof step === 'number' ? questions[step] : undefined

  return (
    <div>
      <Progress done={index} total={questions.length} />
      <ol className="space-y-3" aria-label="Conversa">
        {shown.map((q, i) => (
          <li key={q.id} className="space-y-2">
            <BotBubble>{q.text(draft)}</BotBubble>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingOne(step === 'answers')
                  setStep(i)
                }}
                className="min-h-12 max-w-[85%] rounded-2xl rounded-br-md bg-accent/20 px-4 py-2 text-right"
                aria-label={`Mudar resposta: ${answerText(q, draft)}`}
              >
                {answerText(q, draft)}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <div ref={currentRef} className="mt-3 scroll-mt-20 space-y-3 pb-4">
        {question ? (
          <>
            <BotBubble>
              {question.text(draft)}
              {question.hint && <span className="mt-1 block text-sm text-zinc-400">{question.hint}</span>}
            </BotBubble>
            <AnswerInput key={question.id} question={question} draft={draft} onAnswer={answer} />
            <Button variant="ghost" className="w-full text-sm" onClick={() => setStep(index === 0 ? 'intro' : index - 1)}>
              Voltar
            </Button>
          </>
        ) : (
          <>
            <BotBubble>Toque numa resposta para mudar.</BotBubble>
            <Button variant="primary" className="w-full" onClick={() => setStep(resume(draft))}>
              Ver o resumo
            </Button>
            <Button variant="ghost" className="w-full text-sm" disabled={busy} onClick={() => void skip()}>
              {skipLabel}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

/** Next question without a valid answer, or the plan when all are answered. */
function resume(d: Draft): Step {
  const pending = firstPending(d)
  return pending === -1 ? 'review' : pending
}

function BotBubble({ children }: { children: ReactNode }) {
  return <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-zinc-800 px-4 py-3 text-zinc-100">{children}</p>
}

function Progress({ done, total }: { done: number; total: number }) {
  return (
    <div className="sticky top-0 z-10 -mx-1 mb-4 bg-zinc-950 px-1 py-2">
      <p className="mb-1 text-sm text-zinc-400">
        {Math.min(done + 1, total)} de {total}
      </p>
      <div
        className="h-1.5 rounded-full bg-zinc-800"
        role="progressbar"
        aria-label="Perguntas respondidas"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${(done / total) * 100}%` }} />
      </div>
    </div>
  )
}
