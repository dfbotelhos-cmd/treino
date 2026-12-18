import { useState } from 'react'
import { page, useUpdate } from './reload'
import { APP_VERSION, takeUpdateNotice } from './version'

// Read before the service worker can claim the page: only a phone that already had the app is controlled now.
const installedBefore = typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller

/**
 * Says what the updates did: "App atualizado" after a new version loaded (the reload alone looks like
 * nothing happened), and, when one arrives mid-workout, that it waits for the workout to end.
 */
export function UpdateBanner() {
  const waiting = useUpdate((s) => s.waiting)
  const offlineReady = useUpdate((s) => s.offlineReady)
  const [updated, setUpdated] = useState(() => takeUpdateNotice(localStorage, APP_VERSION, installedBefore))

  if (!waiting && !offlineReady && !updated) return null

  return (
    <div role="status" className="m-3 flex items-center gap-3 rounded-xl bg-zinc-800 p-3 text-sm">
      <span className="flex-1">
        {waiting
          ? 'Versão nova pronta. Ela entra quando o treino acabar.'
          : updated
            ? `App atualizado: versão ${APP_VERSION}.`
            : 'Pronto para usar sem internet.'}
      </span>
      {waiting ? (
        <button
          type="button"
          className="min-h-12 rounded-lg bg-accent px-4 font-semibold text-zinc-950"
          onClick={() => page.reload()}
        >
          Atualizar agora
        </button>
      ) : (
        <button
          type="button"
          className="min-h-12 rounded-lg px-3 text-zinc-300"
          onClick={() => {
            useUpdate.setState({ offlineReady: false })
            setUpdated(false)
          }}
        >
          Fechar
        </button>
      )}
    </div>
  )
}
