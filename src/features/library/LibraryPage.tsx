import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../../components/ui/PageHeader'
import { db } from '../../db/db'
import { ExerciseBrowser } from './ExerciseBrowser'

export function LibraryPage() {
  const exercises = useLiveQuery(() => db.exercises.toArray())
  const navigate = useNavigate()

  return (
    <>
      <Link to="/fichas" className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-accent">
        ← Fichas
      </Link>
      <PageHeader title="Biblioteca" />
      <Link
        to="/fichas/biblioteca/novo"
        className="mb-4 flex min-h-12 items-center justify-center rounded-xl bg-accent font-semibold text-zinc-950"
      >
        + Novo exercício
      </Link>
      {exercises ? (
        <ExerciseBrowser exercises={exercises} onSelect={(e) => void navigate(`/fichas/biblioteca/${e.id}`)} />
      ) : (
        <p className="text-zinc-400">Carregando…</p>
      )}
    </>
  )
}
