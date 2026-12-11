import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Ajustes" />
      <div className="space-y-3">
        <ComingSoon phase={3}>Incrementos de carga por equipamento e semanas até o deload.</ComingSoon>
        <ComingSoon phase={6}>Backup e restauração em JSON, exportar histórico em CSV.</ComingSoon>
      </div>
    </>
  )
}
