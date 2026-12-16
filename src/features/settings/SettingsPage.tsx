import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { PageHeader } from '../../components/ui/PageHeader'
import { NumberStepper } from '../../components/ui/NumberStepper'
import { Toggle } from '../../components/ui/Toggle'
import { useDeloadStatus, useSettings } from '../../db/hooks'
import { updateSettings } from '../../db/repos/settings'
import { applyAccent, ACCENTS, DEFAULT_ACCENT } from '../../app/theme'
import { DeloadCard } from '../deload/DeloadCard'
import { LoadIncrements } from './LoadIncrements'
import { DataSection } from './DataSection'
import { AccountSection } from './AccountSection'
import { useAccount } from '../../cloud/accountFlow'
import { APP_VERSION } from '../../app/version'

const vibrationSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

export function SettingsPage() {
  const settings = useSettings()
  const deload = useDeloadStatus()
  const { hash } = useLocation()
  const signedIn = useAccount((s) => s.uid !== null)
  const loaded = Boolean(settings)
  // "/ajustes#dados" (the backup reminder) opens the page at that section.
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [loaded, hash])
  if (!settings) return <PageHeader title="Ajustes" subtitle="Carregando…" />
  const accent = settings.accent ?? DEFAULT_ACCENT

  return (
    <>
      <PageHeader title="Ajustes" />

      <Section title="Seu plano">
        <p className="mb-3 text-sm text-zinc-400">
          Responda de novo às perguntas iniciais para montar outra ficha e outro cardápio. Os treinos que você já fez
          continuam no histórico.
        </p>
        <Link
          to="/perguntas"
          className="flex min-h-12 items-center justify-center rounded-xl bg-zinc-800 px-4 font-semibold text-zinc-50"
        >
          Refazer perguntas
        </Link>
      </Section>

      <Section title="Cor de destaque">
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Cor de destaque">
          {ACCENTS.map((a) => (
            <button
              key={a.name}
              type="button"
              role="radio"
              aria-checked={accent === a.name}
              onClick={() => {
                applyAccent(a.name)
                void updateSettings({ accent: a.name })
              }}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl bg-zinc-800 text-sm ${
                accent === a.name ? 'ring-2 ring-zinc-50' : ''
              }`}
            >
              <span className="h-6 w-6 rounded-full" style={{ backgroundColor: a.swatch }} aria-hidden="true" />
              {a.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Fim do descanso">
        <Toggle label="Som" checked={settings.soundEnabled} onChange={(soundEnabled) => void updateSettings({ soundEnabled })} />
        <Toggle
          label="Vibração"
          checked={settings.vibrationEnabled}
          onChange={(vibrationEnabled) => void updateSettings({ vibrationEnabled })}
        />
        <p className="mt-2 text-sm text-zinc-400">
          No iPhone o som respeita a chave de silencioso.
          {!vibrationSupported && ' Este navegador não permite vibrar (o iPhone não permite).'}
        </p>
      </Section>

      <Section title="Deload">
        <NumberStepper
          label="Deload a cada (semanas)"
          value={settings.deloadEveryWeeks}
          min={4}
          max={12}
          onChange={(deloadEveryWeeks) => void updateSettings({ deloadEveryWeeks })}
        />
        <p className="mb-3 mt-1 text-sm text-zinc-400">
          Recomendado: 6 a 8. Na semana de deload cada exercício tem metade das séries, com a mesma carga.
        </p>
        {deload && <DeloadCard status={deload} showWhenNone />}
      </Section>

      <Section title="Incrementos de carga">
        <p className="mb-2 text-sm text-zinc-400">
          O menor aumento possível em cada equipamento. A sugestão de subir carga sempre arredonda para ele.
        </p>
        <LoadIncrements
          value={settings.loadIncrements}
          onChange={(loadIncrements) => void updateSettings({ loadIncrements })}
        />
      </Section>

      <Section title="Metas da dieta">
        <div className="grid grid-cols-2 gap-3">
          <NumberStepper
            label="Calorias (kcal)"
            value={settings.dietTargets.kcal}
            step={50}
            min={1200}
            max={5000}
            onChange={(kcal) => void updateSettings({ dietTargets: { ...settings.dietTargets, kcal } })}
          />
          <NumberStepper
            label="Proteína (g)"
            value={settings.dietTargets.proteinG}
            step={5}
            min={50}
            max={300}
            onChange={(proteinG) => void updateSettings({ dietTargets: { ...settings.dietTargets, proteinG } })}
          />
        </div>
        <p className="mt-2 text-sm text-zinc-400">
          {settings.dietPlan
            ? `Do plano montado pelas perguntas: ~${settings.dietPlan.kcal.toLocaleString('pt-BR')} kcal e ~${settings.dietPlan.proteinG} g.`
            : 'Do seu plano de dieta: ~3.000 kcal e ~160 g.'}{' '}
          Mude só com orientação de nutricionista.
        </p>
      </Section>

      <Section title="Dados" id="dados">
        <DataSection />
      </Section>

      {signedIn && (
        <Section title="Conta" id="conta">
          <AccountSection />
        </Section>
      )}

      <p className="mb-4 text-center text-sm text-zinc-400">Versão do app: {APP_VERSION}</p>
    </>
  )
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mb-4 scroll-mt-4 rounded-2xl bg-zinc-900 p-4">
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}
