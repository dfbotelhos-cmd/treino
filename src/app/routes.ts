import type { RouteObject } from 'react-router'
import { Layout } from './Layout'
import { TodayPage } from '../features/today/TodayPage'
import { TemplatesPage } from '../features/templates/TemplatesPage'
import { TemplateEditorPage } from '../features/templates/TemplateEditorPage'
import { LibraryPage } from '../features/library/LibraryPage'
import { ExerciseEditPage } from '../features/library/ExerciseEditPage'
import { SettingsPage } from '../features/settings/SettingsPage'

// Progress (charts) and Diet are lazy-loaded so they don't slow down opening "Hoje".
// The library lives under /fichas so the "Fichas" tab stays highlighted.
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: TodayPage },
      { path: 'fichas', Component: TemplatesPage },
      { path: 'fichas/biblioteca', Component: LibraryPage },
      { path: 'fichas/biblioteca/:exerciseId', Component: ExerciseEditPage },
      { path: 'fichas/:templateId', Component: TemplateEditorPage },
      {
        path: 'progresso',
        lazy: () => import('../features/progress/ProgressPage').then((m) => ({ Component: m.default })),
      },
      {
        path: 'dieta',
        lazy: () => import('../features/diet/DietPage').then((m) => ({ Component: m.default })),
      },
      { path: 'ajustes', Component: SettingsPage },
    ],
  },
]
