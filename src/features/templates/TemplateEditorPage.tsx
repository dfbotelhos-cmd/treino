import { Link, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useExerciseMap, useTemplates } from '../../db/hooks'
import { TemplateEditor } from './editor/TemplateEditor'

export function TemplateEditorPage() {
  const { templateId = '' } = useParams()
  const [params] = useSearchParams()
  const template = useLiveQuery(async () => (await db.templates.get(templateId)) ?? null, [templateId])
  const exercises = useExerciseMap()
  // Right after "Monte seu treino": the new fichas, one after the other.
  const building = params.get('montar')?.split(',').filter(Boolean) ?? []
  const position = building.indexOf(templateId)

  return (
    <>
      <Link to="/fichas" className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-accent">
        ← Fichas
      </Link>
      {position >= 0 && (
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">
          Ficha {position + 1} de {building.length}: escolha os exercícios
        </p>
      )}
      {template === undefined || !exercises ? (
        <p className="text-zinc-400">Carregando…</p>
      ) : template === null ? (
        <p className="text-zinc-300">Ficha não encontrada.</p>
      ) : (
        // key: a different template starts a fresh draft
        <TemplateEditor key={template.id} initial={template} exercises={exercises} />
      )}
      {position >= 0 && <NextFicha ids={building} position={position} />}
    </>
  )
}

function NextFicha({ ids, position }: { ids: string[]; position: number }) {
  const templates = useTemplates()
  const nextId = ids[position + 1]
  const next = templates?.find((t) => t.id === nextId)
  const to = next ? `/fichas/${next.id}?montar=${ids.join(',')}` : '/'
  return (
    <Link
      to={to}
      replace
      className="mt-3 mb-6 flex min-h-12 items-center justify-center rounded-xl bg-zinc-800 px-4 font-semibold active:bg-zinc-700"
    >
      {next ? `Próxima ficha: ${next.name} →` : 'Concluir ✓'}
    </Link>
  )
}
