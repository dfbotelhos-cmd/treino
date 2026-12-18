import type { ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { targetDate, weeklyPaceKg } from '../../lib/plan/weightGoal'
import type { OnboardingAnswers } from '../../types/plan'
import { dayLabel, WEEK_ORDER } from './questions'

interface Props {
  answers: OnboardingAnswers
  /** First run: the fichas come next. Refazer perguntas: they stay as they are. */
  hasTemplates: boolean
  busy: boolean
  skipLabel: string
  onSave: () => void
  onEdit: () => void
  onSkip: () => void
}

const kg = (n: number) => `${String(n).replace('.', ',')} kg`
const monthYear = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(`${iso}T12:00:00`))

/** The answers in two short cards, before saving them. */
export function AnswersReview({ answers, hasTemplates, busy, skipLabel, onSave, onEdit, onSkip }: Props) {
  const pace = String(weeklyPaceKg(answers.goal, answers.age)).replace('.', ',')
  const date = targetDate(new Date(), answers.weightKg, answers.targetKg, answers.goal, answers.age)
  const days = WEEK_ORDER.filter((d) => answers.days.includes(d))

  return (
    <div className="space-y-4">
      <Card title="Seu peso">
        <p className="text-zinc-200">
          {answers.goal === 'maintain'
            ? `Manter perto de ${kg(answers.weightKg)}.`
            : `De ${kg(answers.weightKg)} para ${kg(answers.targetKg)}, por volta de ${monthYear(date)} (cerca de ${pace} kg por semana).`}
        </p>
      </Card>

      <Card title="Seu treino">
        <p className="text-zinc-200">
          {days.length} dias por semana: {days.map(dayLabel).join(', ')}.
        </p>
        <p className="mt-1 text-sm text-zinc-400">
          {hasTemplates
            ? 'Suas fichas não mudam. Para trocar os dias, use Fichas → Semana.'
            : 'Depois você monta suas fichas: escolhe os exercícios, as séries e as repetições.'}
        </p>
      </Card>

      <div className="space-y-2 pb-4">
        <Button variant="primary" className="w-full" disabled={busy} onClick={onSave}>
          {hasTemplates ? 'Salvar respostas' : 'Salvar e montar meu treino'}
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
