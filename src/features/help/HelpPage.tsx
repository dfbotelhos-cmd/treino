import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { TOUR_STEPS } from '../../lib/tour'
import { startTour } from '../tour/tourStore'

const ANSWERS: { q: string; a: string }[] = [
  {
    q: 'Como monto o meu treino?',
    a: 'Em Fichas → Montar o treino do zero: escolha os dias, como dividir (Push/Pull/Pernas, A/B/C…) e se quer uma ou duas versões de cada treino (ex.: Push A e Push B). Depois, em cada ficha, toque em Adicionar exercícios e ajuste séries, repetições e descanso.',
  },
  {
    q: 'Como funciona um treino?',
    a: 'Na Hoje, toque em Iniciar treino. O app mostra um exercício por vez: anote a carga e as repetições de cada série e toque em Série feita. O descanso conta sozinho.',
  },
  {
    q: 'Onde vejo minha evolução?',
    a: 'Em Progresso: os treinos que você fez, a carga de cada exercício ao longo do tempo, as séries por músculo e o seu peso.',
  },
  {
    q: 'Funciona sem internet?',
    a: 'Sim, tudo. Com conta, o que você anotar vai para a nuvem quando a internet voltar.',
  },
  {
    q: 'Como não perco meus dados?',
    a: 'Com conta, tudo já fica salvo na nuvem. Sem conta, salve um backup em Ajustes → Dados.',
  },
]

/** The "?" of every screen: the tour again, and quick answers about the app. Works offline. */
export default function HelpPage() {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title="Ajuda" subtitle="Tire dúvidas sobre o app." help={false} />
      <Button
        className="mb-5 w-full"
        onClick={() => {
          startTour()
          void navigate(TOUR_STEPS[0]?.path ?? '/')
        }}
      >
        Ver o tour do app de novo
      </Button>
      <ul className="space-y-2">
        {ANSWERS.map(({ q, a }) => (
          <li key={q} className="rounded-2xl bg-zinc-900">
            <details>
              <summary className="flex min-h-12 cursor-pointer items-center px-4 py-3 font-semibold">{q}</summary>
              <p className="px-4 pb-4 text-zinc-300">{a}</p>
            </details>
          </li>
        ))}
      </ul>
    </>
  )
}
