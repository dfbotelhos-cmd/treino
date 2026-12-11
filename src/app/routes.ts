import type { RouteObject } from 'react-router'
import { Layout } from './Layout'
import { TodayPage } from '../features/today/TodayPage'
import { TemplatesPage } from '../features/templates/TemplatesPage'
import { SettingsPage } from '../features/settings/SettingsPage'

// Progress (charts) and Diet are lazy-loaded so they don't slow down opening "Hoje".
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: TodayPage },
      { path: 'fichas', Component: TemplatesPage },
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
