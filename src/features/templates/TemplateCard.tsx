import { Link, useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { deleteTemplate, duplicateTemplate, moveTemplate } from '../../db/repos/templates'
import { hasErrors, validateTemplate } from '../../lib/validation'
import type { WorkoutTemplate } from '../../types/domain'
import { TimeBadge } from './TimeBadge'

interface Props {
  template: WorkoutTemplate
  isFirst: boolean
  isLast: boolean
}

export function TemplateCard({ template, isFirst, isLast }: Props) {
  const navigate = useNavigate()
  const invalid = hasErrors(validateTemplate(template))

  const onDuplicate = async () => {
    const id = await duplicateTemplate(template.id)
    if (id) void navigate(`/fichas/${id}`)
  }

  const onDelete = async () => {
    if (window.confirm(`Excluir a ficha "${template.name}"? Os dias da semana com ela viram descanso.`)) {
      await deleteTemplate(template.id)
    }
  }

  return (
    <li className="rounded-2xl bg-zinc-900 p-4">
      <Link to={`/fichas/${template.id}`} className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">{template.name}</h3>
          <p className="text-sm text-zinc-400">{template.items.length} exercícios</p>
          {invalid && <p className="text-sm text-danger">Tem campos para corrigir</p>}
        </div>
        <TimeBadge template={template} />
      </Link>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button aria-label={`Subir ${template.name}`} disabled={isFirst} onClick={() => void moveTemplate(template.id, -1)}>
          ↑
        </Button>
        <Button aria-label={`Descer ${template.name}`} disabled={isLast} onClick={() => void moveTemplate(template.id, 1)}>
          ↓
        </Button>
        <Button onClick={() => void onDuplicate()}>Duplicar</Button>
        <Button variant="danger" onClick={() => void onDelete()}>
          Excluir
        </Button>
      </div>
    </li>
  )
}
