import type { Profile } from '../types/domain'

export interface TourStep {
  /** Screen the tour opens for this step. */
  path: string
  title: string
  text: string
}

/** The assistant presents each part of the app, in the order of the bottom bar, then the help page. */
export const TOUR_STEPS: readonly TourStep[] = [
  {
    path: '/',
    title: 'Hoje',
    text: 'Aqui aparece o treino do dia. Na academia, toque em Iniciar treino: o app mostra um exercício por vez e o que você fez na última vez. Você anota a carga e as repetições, e ele conta o descanso.',
  },
  {
    path: '/fichas',
    title: 'Fichas',
    text: 'Aqui você monta o seu treino: as fichas, os exercícios de cada uma, as séries e as repetições, e a ficha de cada dia da semana. Na Biblioteca estão todos os exercícios.',
  },
  {
    path: '/progresso',
    title: 'Progresso',
    text: 'Seu histórico: os treinos feitos no calendário, a evolução da carga em cada exercício, as séries por músculo na semana e o seu peso rumo à meta.',
  },
  {
    path: '/ajustes',
    title: 'Ajustes',
    text: 'Refaça as perguntas, mude a cor do app e o som do descanso, salve um backup e cuide da sua conta.',
  },
  {
    path: '/ajuda',
    title: 'Ajuda',
    text: 'Ficou com dúvida? Toque no ? no alto das telas: dá para ver este tour de novo e ler respostas rápidas sobre o app. Tudo funciona sem internet.',
  },
]

/** Once per account, right after the first questions (answered or skipped). */
export function shouldStartTour(profile: Profile | undefined): boolean {
  return Boolean(profile?.onboarding) && !profile?.tour
}
