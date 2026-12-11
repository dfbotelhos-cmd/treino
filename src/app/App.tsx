import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { useSettings } from '../db/hooks'
import { applyAccent } from './theme'
import { router } from './router'

export function App() {
  const accent = useSettings()?.accent
  // Settings are the source of truth (they go into backups); keeps <html data-accent> in sync.
  useEffect(() => {
    if (accent) applyAccent(accent)
  }, [accent])
  return <RouterProvider router={router} />
}
