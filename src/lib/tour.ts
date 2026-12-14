import type { Profile } from '../types/domain'

export interface TourStep {
  /** Screen the tour opens for this step. */
  path: string
  title: string
  text: string
}

/** The assistant presents each part of the app, in the order of the bottom bar, then the help chat. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    path: '/',
    title: 'Hoje',
    text: 'Aqui aparece o treino do dia e o tempo estimado. Na academia, toque em Iniciar treino: o app mostra um exercício por vez, sugere a carga, conta o descanso e guarda cada série.',
  },
  {
    path: '/fichas',
    title: 'Fichas',
    text: 'Suas fichas e a semana: escolha a ficha de cada dia, mude exercícios, séries e repetições ou crie uma ficha nova. Na Biblioteca estão todos os exercícios.',
  },
  {
    path: '/progresso',
    title: 'Progresso',
    text: 'Seu histórico: os treinos feitos no calendário, a evolução da carga em cada exercício, as séries por músculo na semana e o seu peso rumo à meta.',
  },
  {
    path: '/dieta',
    title: 'Dieta',
    text: 'O cardápio do dia: marque cada refeição quando comer e veja as calorias e a proteína contra a meta. Tem trocas equivalentes e, se você tem restrições, o "Posso comer?".',
  },
  {
    path: '/ajustes',
    title: 'Ajustes',
    text: 'Refaça as perguntas, mude a cor do app, o som do descanso e as metas da dieta, salve um backup e cuide da sua conta.',
  },
  {
    path: '/ajuda',
    title: 'Ajuda',
    text: 'Ficou com dúvida? Toque no ? no alto das telas para falar comigo. Eu explico o app e tiro dúvidas de treino e dieta. Só o chat precisa de internet: o resto funciona sem.',
  },
]

/** Once per account, right after the first questions (answered or skipped). */
export function shouldStartTour(profile: Profile | undefined): boolean {
  return Boolean(profile?.onboarding) && !profile?.tour
}
