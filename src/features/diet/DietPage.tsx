import { PageHeader } from '../../components/ui/PageHeader'
import { ComingSoon } from '../../components/ui/ComingSoon'
import { meals } from '../../db/seed/diet'

export default function DietPage() {
  const kcal = meals.reduce((s, m) => s + m.kcal, 0)
  const protein = meals.reduce((s, m) => s + m.proteinG, 0)
  return (
    <>
      <PageHeader
        title="Dieta"
        subtitle={`Cardápio base: ${kcal.toLocaleString('pt-BR')} kcal · ${protein} g de proteína`}
      />
      <ComingSoon phase={5}>Cardápio do dia com checkboxes, totais vs meta, trocas e alertas de vitamina C.</ComingSoon>
    </>
  )
}
