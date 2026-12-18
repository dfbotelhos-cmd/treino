import { redirect, type RouteObject } from 'react-router'
import { Layout } from './Layout'
import { TodayPage } from '../features/today/TodayPage'
import { TemplatesPage } from '../features/templates/TemplatesPage'
import { TemplateEditorPage } from '../features/templates/TemplateEditorPage'
import { BuildWorkoutPage } from '../features/templates/builder/BuildWorkoutPage'
import { LibraryPage } from '../features/library/LibraryPage'
import { ExerciseEditPage } from '../features/library/ExerciseEditPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { WorkoutPage } from '../features/workout/WorkoutPage'
import { SummaryPage } from '../features/workout/SummaryPage'

// Progress (charts), Help and the first questions are lazy-loaded so they don't slow down opening "Hoje".
// The library lives under /fichas so the "Fichas" tab stays highlighted.
export const routes: RouteObject[] = [
  // Gym mode: full screen, no bottom bar.
  { path: '/treino', Component: WorkoutPage },
  // The first questions again (from Ajustes): also full screen.
  {
    path: '/perguntas',
    lazy: () => import('../features/onboarding/RedoQuestionsPage').then((m) => ({ Component: m.RedoQuestionsPage })),
  },
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: TodayPage },
      { path: 'treino/resumo/:sessionId', Component: SummaryPage },
      { path: 'fichas', Component: TemplatesPage },
      { path: 'fichas/montar', Component: BuildWorkoutPage },
      { path: 'fichas/biblioteca', Component: LibraryPage },
      { path: 'fichas/biblioteca/:exerciseId', Component: ExerciseEditPage },
      { path: 'fichas/:templateId', Component: TemplateEditorPage },
      {
        path: 'progresso',
        lazy: () => import('../features/progress/ProgressPage').then((m) => ({ Component: m.default })),
      },
      {
        path: 'progresso/exercicios/:exerciseId',
        lazy: () =>
          import('../features/progress/exercises/ExerciseProgressPage').then((m) => ({ Component: m.default })),
      },
      // The diet tab is gone (Vortex Progression is about training): old links open "Hoje".
      { path: 'dieta', loader: () => redirect('/') },
      { path: 'ajustes', Component: SettingsPage },
      // Help (the "?" in the page headers): the chat is only downloaded when opened.
      { path: 'ajuda', lazy: () => import('../features/help/HelpPage').then((m) => ({ Component: m.default })) },
    ],
  },
]
