import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'
import { db } from '../../db/db'
import { useSettings } from '../../db/hooks'
import type { Settings } from '../../types/domain'

const vibrationSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

export function SettingsPage() {
  const settings = useSettings()
  const set = (patch: Partial<Settings>) => void db.settings.update('app', patch)

  return (
    <>
      <PageHeader title="Ajustes" />
      {settings && (
        <section className="mb-4 rounded-2xl bg-zinc-900 p-4">
          <h2 className="mb-2 text-lg font-semibold">Fim do descanso</h2>
          <Toggle label="Som" checked={settings.soundEnabled} onChange={(soundEnabled) => set({ soundEnabled })} />
          <Toggle
            label="Vibração"
            checked={settings.vibrationEnabled}
            onChange={(vibrationEnabled) => set({ vibrationEnabled })}
          />
          <p className="mt-2 text-sm text-zinc-400">
            No iPhone o som respeita a chave de silencioso.
            {!vibrationSupported && ' Este navegador não permite vibrar (o iPhone não permite).'}
          </p>
        </section>
      )}
      <div className="space-y-3">
        <ComingSoon phase={3}>Incrementos de carga por equipamento e semanas até o deload.</ComingSoon>
        <ComingSoon phase={6}>Backup e restauração em JSON, exportar histórico em CSV.</ComingSoon>
      </div>
    </>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between">
      <span className="text-lg">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-7 w-7 accent-emerald-400"
      />
    </label>
  )
}
