import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useExerciseMap } from '../../db/hooks'
import { TemplateEditor } from './editor/TemplateEditor'

export function TemplateEditorPage() {
  const { templateId = '' } = useParams()
  const template = useLiveQuery(async () => (await db.templates.get(templateId)) ?? null, [templateId])
  const exercises = useExerciseMap()

  return (
    <>
      <Link to="/fichas" className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-accent">
        ← Fichas
      </Link>
      {template === undefined || !exercises ? (
        <p className="text-zinc-400">Carregando…</p>
      ) : template === null ? (
        <p className="text-zinc-300">Ficha não encontrada.</p>
      ) : (
        // key: a different template starts a fresh draft
        <TemplateEditor key={template.id} initial={template} exercises={exercises} />
      )}
    </>
  )
}
