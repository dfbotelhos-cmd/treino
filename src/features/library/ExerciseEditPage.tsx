import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { blankExercise, removeExercise, saveExercise } from '../../db/repos/exercises'
import type { Exercise } from '../../types/domain'
import { ExerciseForm } from './ExerciseForm'

const NEW = 'novo'

export function ExerciseEditPage() {
  const { exerciseId = NEW } = useParams()
  const navigate = useNavigate()
  const all = useLiveQuery(() => db.exercises.toArray())
  const isNew = exerciseId === NEW
  const exercise = isNew ? undefined : all?.find((e) => e.id === exerciseId)

  const onSave = async (e: Exercise) => {
    await saveExercise(e)
    void navigate('/fichas/biblioteca')
  }

  const onRemove = async (e: Exercise) => {
    if (!window.confirm(`Excluir "${e.name}" da biblioteca?`)) return
    const result = await removeExercise(e.id)
    if (result.status === 'inUse') {
      window.alert(`Não dá para excluir: está nas fichas ${result.templateNames.join(', ')}. Remova de lá primeiro.`)
      return
    }
    if (result.status === 'archived') window.alert('Tem histórico de treinos, então foi arquivado (some da biblioteca).')
    void navigate('/fichas/biblioteca')
  }

  return (
    <>
      <Link to="/fichas/biblioteca" className="-ml-2 mb-2 inline-flex min-h-12 items-center px-2 text-accent">
        ← Biblioteca
      </Link>
      {!all ? (
        <p className="text-zinc-400">Carregando…</p>
      ) : !isNew && !exercise ? (
        <p className="text-zinc-300">Exercício não encontrado.</p>
      ) : (
        <ExerciseForm
          key={exerciseId}
          initial={exercise ?? blankExercise()}
          isNew={isNew}
          library={all}
          onSave={(e) => void onSave(e)}
          onRemove={isNew ? undefined : (e) => void onRemove(e)}
        />
      )}
    </>
  )
}
