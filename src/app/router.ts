import { createHashRouter } from 'react-router'
import { routes } from './routes'

// Hash routing: static hosts like GitHub Pages have no SPA rewrites, so deep links
// and reloads (/#/fichas) always work, online or offline.
export const router = createHashRouter(routes)
