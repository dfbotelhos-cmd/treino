import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { useSettings } from '../db/hooks'
import { applyAccent } from './theme'
import { router } from './router'

export function App() {
  const settings = useSettings()
  const loaded = settings !== undefined
  const accent = settings?.accent
  // Settings are the source of truth (they go into backups); keeps <html data-accent> in sync.
  // No color chosen = the default (also replaces a default kept from an older version).
  useEffect(() => {
    if (loaded) applyAccent(accent)
  }, [loaded, accent])
  return <RouterProvider router={router} />
}
