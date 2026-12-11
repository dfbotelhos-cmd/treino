import { useRegisterSW } from 'virtual:pwa-register/react'

/** Shows when a new version is downloaded; the user decides when to reload (never mid-set). */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh && !offlineReady) return null

  return (
    <div role="status" className="m-3 flex items-center gap-3 rounded-xl bg-zinc-800 p-3 text-sm">
      <span className="flex-1">
        {needRefresh ? 'Nova versão disponível.' : 'Pronto para usar sem internet.'}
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
        }}
      >
        Fechar
      </button>
    </div>
  )
}
