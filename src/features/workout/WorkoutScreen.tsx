import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useExerciseMap, useSettings } from '../../db/hooks'
import { updateTemplateItem } from '../../db/repos/templates'
import { formatRest } from '../../lib/format'
import { progress } from '../../lib/workoutFlow'
import {
  adjustRest,
  jumpTo,
  jumpToExercise,
  logSet,
  setEntryNote,
  setEntrySetCount,
  skipRest,
  substituteExercise,
} from '../../lib/session'
import { useWorkoutStore } from '../../store/workoutStore'
import type { Session, TemplateItem } from '../../types/domain'
import { ExerciseView } from './ExerciseView'
import { NoteSheet } from './NoteSheet'
import { OverviewSheet } from './OverviewSheet'
import { RestTimer } from './RestTimer'
import { SetsSheet } from './SetsSheet'
import { SubstituteSheet } from './SubstituteSheet'
import { WorkoutHeader } from './WorkoutHeader'

type Panel = 'none' | 'overview' | 'substitute' | 'sets' | 'note'

const NOTICE_MS = 4000

function supersetInfo(items: TemplateItem[], index: number, nameOf: (i: TemplateItem) => string): string | null {
  const item = items[index]
  if (!item?.supersetGroupId) return null
  const group = items.filter((i) => i.supersetGroupId === item.supersetGroupId)
  const pos = group.indexOf(item)
  const partner = group[pos === 0 ? 1 : 0]
  if (pos === 0 && partner) return `Superset 1/2 · depois direto: ${nameOf(partner)}`
  return `Superset 2/2 · depois descanso ${formatRest(item.restSec)}`
}

export function WorkoutScreen({ session }: { session: Session }) {
  const update = useWorkoutStore((s) => s.update)
  const finish = useWorkoutStore((s) => s.finish)
  const discard = useWorkoutStore((s) => s.discard)
  const exercises = useExerciseMap()
  const settings = useSettings()
  const navigate = useNavigate()
  const [panel, setPanel] = useState<Panel>('none')
  const [notice, setNotice] = useState<string | null>(null)
  // The live template (not the snapshot): to show and save "na ficha" changes. null = deleted.
  const liveTemplate = useLiveQuery(async () => (await db.templates.get(session.templateId)) ?? null, [session.templateId])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  if (!exercises || !settings || liveTemplate === undefined) return <p className="text-zinc-400">Carregando…</p>

  const { entryIndex, setIndex } = session.position
  const entry = session.entries[entryIndex]
  const item = session.templateSnapshot.items[entryIndex]
  const { done, total } = progress(session)
  const allDone = done === total
  const nameOf = (id: string | undefined) => (id ? exercises.get(id)?.name : undefined) ?? 'Exercício'
  const templateItem = liveTemplate?.items.find((i) => i.id === entry?.templateItemId)

  const saveToTemplate = async (patch: Parameters<typeof updateTemplateItem>[2], success: string) => {
    if (!entry) return
    const ok = await updateTemplateItem(session.templateId, entry.templateItemId, patch)
    setNotice(ok ? success : 'Não achei esse exercício na ficha: a mudança valeu só hoje.')
  }
  const templateName = liveTemplate?.name ?? session.templateSnapshot.name

  const onFinish = async () => {
    const missing = total - done
    if (missing > 0 && !window.confirm(`Faltam ${missing} séries. Finalizar mesmo assim?`)) return
    const id = await finish()
    if (id) void navigate(`/treino/resumo/${id}`, { replace: true })
  }

  const onDiscard = async () => {
    if (!window.confirm('Descartar este treino? Tudo que foi registrado nele será apagado.')) return
    await discard()
    void navigate('/', { replace: true })
  }

  return (
    <>
      <WorkoutHeader
        title={session.templateSnapshot.name}
        startedAt={session.startedAt}
        done={done}
        total={total}
        onOverview={() => setPanel('overview')}
        onFinish={() => void onFinish()}
      />

      {session.isDeload && (
        <p className="mb-3 rounded-xl bg-zinc-900 px-3 py-2 text-sm text-zinc-300">
          <strong className="text-zinc-50">Semana de deload:</strong> metade das séries, mesma carga, longe da falha.
        </p>
      )}
      {notice && (
        <p role="status" className="mb-3 rounded-xl bg-accent/15 px-3 py-2 text-sm font-medium text-accent">
          {notice}
        </p>
      )}

      {session.restEndsAt !== undefined && !allDone && (
        <RestTimer
          restEndsAt={session.restEndsAt}
          nextLabel={`${nameOf(entry?.exerciseId)} — série ${setIndex + 1}`}
          sound={settings.soundEnabled}
          vibration={settings.vibrationEnabled}
          onAdjust={(delta) => update((s) => adjustRest(s, delta, Date.now()))}
          onSkip={() => update(skipRest)}
        />
      )}

      {allDone && (
        <section className="mb-4 rounded-2xl bg-accent p-4 text-zinc-950">
          <p className="text-2xl font-bold">Treino completo! 💪</p>
          <button
            type="button"
            onClick={() => void onFinish()}
            className="mt-3 min-h-16 w-full rounded-xl bg-zinc-950 text-xl font-bold text-accent"
          >
            Finalizar e ver resumo
          </button>
        </section>
      )}

      {entry && item && (
        <ExerciseView
          entry={entry}
          item={item}
          exercise={exercises.get(entry.exerciseId)}
          originalName={entry.substitutedFromId ? nameOf(entry.substitutedFromId) : undefined}
          setIndex={setIndex}
          supersetInfo={supersetInfo(session.templateSnapshot.items, entryIndex, (i) => nameOf(i.exerciseId))}
          isDeload={session.isDeload}
          settings={settings}
          onConfirm={(values) => update((s) => logSet(s, entryIndex, setIndex, values, Date.now()))}
          onSelectSet={(k) => update((s) => jumpTo(s, entryIndex, k))}
          onSubstitute={() => setPanel('substitute')}
          onSets={() => setPanel('sets')}
          onNote={() => setPanel('note')}
        />
      )}

      <button
        type="button"
        onClick={() => void onDiscard()}
        className="mt-8 min-h-12 w-full rounded-xl text-sm text-zinc-400"
      >
        Descartar treino
      </button>

      {panel === 'overview' && (
        <OverviewSheet
          session={session}
          exercises={exercises}
          onClose={() => setPanel('none')}
          onJump={(i) => {
            update((s) => jumpToExercise(s, i))
            setPanel('none')
          }}
        />
      )}
      {panel === 'substitute' && entry && (
        <SubstituteSheet
          originalId={entry.substitutedFromId ?? entry.exerciseId}
          currentId={entry.exerciseId}
          exercises={exercises}
          canSaveToTemplate={Boolean(templateItem)}
          onClose={() => setPanel('none')}
          onPick={(id, save) => {
            update((s) => substituteExercise(s, entryIndex, id))
            setPanel('none')
            const picked = exercises.get(id)
            if (save && picked) {
              void saveToTemplate(
                { exerciseId: id, execSecondsPerSet: picked.defaultExecSecondsPerSet },
                `Ficha ${templateName}: ${picked.name} também nos próximos treinos.`,
              )
            }
          }}
        />
      )}
      {panel === 'sets' && entry && (
        <SetsSheet
          exerciseName={nameOf(entry.exerciseId)}
          current={entry.sets.length}
          doneCount={entry.sets.filter(Boolean).length}
          templateSets={session.isDeload ? null : (templateItem?.sets ?? null)}
          isDeload={session.isDeload}
          onClose={() => setPanel('none')}
          onSave={(count, save) => {
            update((s) => setEntrySetCount(s, entryIndex, count))
            setPanel('none')
            if (save) {
              void saveToTemplate(
                { sets: count },
                `Ficha ${templateName}: ${nameOf(entry.exerciseId)} agora com ${count} séries.`,
              )
            }
          }}
        />
      )}
      {panel === 'note' && entry && (
        <NoteSheet
          title={nameOf(entry.exerciseId)}
          initial={entry.note}
          onClose={() => setPanel('none')}
          onSave={(note) => {
            update((s) => setEntryNote(s, entryIndex, note))
            setPanel('none')
          }}
        />
      )}
    </>
  )
}
