import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Progresso" />
      <ComingSoon phase={4}>
        Histórico, gráficos de carga e 1RM, séries por músculo, peso corporal e sequência de treinos.
      </ComingSoon>
    </>
  )
}
