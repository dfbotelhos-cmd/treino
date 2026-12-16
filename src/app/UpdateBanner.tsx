import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { db } from '../db/db'
import { APP_VERSION, takeUpdateNotice } from './version'

// Read before the service worker can claim the page: only a phone that already had the app is controlled now.
const installedBefore = typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller

/**
 * New versions: outside a workout the app takes them right away (fixes reach the phone without a tap);
 * during a workout it only shows the banner, and the user decides when to reload (never mid-set).
 * After an update it says "App atualizado", since the reload alone looks like nothing happened.
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      // A phone keeps the app open for days: look for a new version whenever it comes back to the front.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {})
      })
    },
  })
  const [updated, setUpdated] = useState(() => takeUpdateNotice(localStorage, APP_VERSION, installedBefore))
  const training = useLiveQuery(async () => (await db.sessions.where('status').equals('inProgress').count()) > 0, [])

  useEffect(() => {
    if (needRefresh && training === false) void updateServiceWorker(true)
  }, [needRefresh, training, updateServiceWorker])

  if (!needRefresh && !offlineReady && !updated) return null

  return (
    <div role="status" className="m-3 flex items-center gap-3 rounded-xl bg-zinc-800 p-3 text-sm">
      <span className="flex-1">
        {needRefresh
          ? 'Nova versão disponível.'
          : updated
            ? `App atualizado: versão ${APP_VERSION}.`
            : 'Pronto para usar sem internet.'}
      </span>
      {needRefresh && (
        <button
          type="button"
          className="min-h-12 rounded-lg bg-accent px-4 font-semibold text-zinc-950"
          onClick={() => void updateServiceWorker(true)}
        >
          Atualizar
        </button>
      )}
      <button
        type="button"
        className="min-h-12 rounded-lg px-3 text-zinc-300"
        onClick={() => {
          setNeedRefresh(false)
          setOfflineReady(false)
          setUpdated(false)
        }}
      >
        Fechar
      </button>
    </div>
  )
}
