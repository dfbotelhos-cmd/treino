import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { NumberStepper } from '../../components/ui/NumberStepper'
import { TextField } from '../../components/ui/TextField'
import { Sheet } from '../../components/ui/Sheet'
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../../lib/labels'
import { validateExercise } from '../../lib/validation'
import { EQUIPMENT, MUSCLE_GROUPS, type Equipment, type Exercise, type MuscleGroup } from '../../types/domain'
import { ExerciseBrowser } from './ExerciseBrowser'

interface Props {
  initial: Exercise
  isNew: boolean
  library: Exercise[]
  onSave: (exercise: Exercise) => void
  onRemove?: (exercise: Exercise) => void
}

const selectClass = 'min-h-12 w-full rounded-xl bg-zinc-800 px-3 text-base'

export function ExerciseForm({ initial, isNew, library, onSave, onRemove }: Props) {
  const [e, setE] = useState(initial)
  const [pickingSub, setPickingSub] = useState(false)
  const errors = validateExercise(e)
  const set = (patch: Partial<Exercise>) => setE((prev) => ({ ...prev, ...patch }))
  const toggleSecondary = (m: MuscleGroup) =>
    set({
      secondaryMuscles: e.secondaryMuscles.includes(m)
        ? e.secondaryMuscles.filter((x) => x !== m)
        : [...e.secondaryMuscles, m],
    })
  const nameOf = (id: string) => library.find((x) => x.id === id)?.name ?? id

  return (
    <>
    <form
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault()
        if (!errors.length) onSave({ ...e, name: e.name.trim() })
      }}
    >
      <h1 className="text-2xl font-bold">{isNew ? 'Novo exercício' : 'Editar exercício'}</h1>
      <TextField label="Nome" required value={e.name} onChange={(name) => set({ name })} />

      <label className="block">
        <span className="mb-1 block text-sm text-zinc-400">Músculo principal</span>
        <select
          className={selectClass}
          value={e.primaryMuscle}
          onChange={(ev) => {
            const primaryMuscle = ev.target.value as MuscleGroup
            set({ primaryMuscle, secondaryMuscles: e.secondaryMuscles.filter((m) => m !== primaryMuscle) })
          }}
        >
          {MUSCLE_GROUPS.map((m) => (
            <option key={m} value={m}>
              {MUSCLE_LABELS[m]}
            </option>
          ))}
        </select>
      </label>

      <fieldset>
        <legend className="mb-1 text-sm text-zinc-400">Músculos secundários</legend>
        <div className="flex flex-wrap gap-2">
          {MUSCLE_GROUPS.filter((m) => m !== e.primaryMuscle).map((m) => {
            const on = e.secondaryMuscles.includes(m)
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() => toggleSecondary(m)}
                className={`min-h-12 rounded-full px-4 text-sm ${on ? 'bg-accent text-zinc-950' : 'bg-zinc-800'}`}
              >
                {MUSCLE_LABELS[m]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-1 block text-sm text-zinc-400">Equipamento (define o incremento de carga)</span>
        <select
          className={selectClass}
          value={e.equipment}
          onChange={(ev) => set({ equipment: ev.target.value as Equipment })}
        >
          {EQUIPMENT.map((q) => (
            <option key={q} value={q}>
              {EQUIPMENT_LABELS[q]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-wrap gap-x-6">
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            className="h-6 w-6 accent-emerald-400"
            checked={e.isCompound}
            onChange={(ev) => set({ isCompound: ev.target.checked })}
          />
          Composto (multiarticular)
        </label>
        <label className="flex min-h-12 items-center gap-3">
          <input
            type="checkbox"
            className="h-6 w-6 accent-emerald-400"
            checked={e.isUnilateral}
            onChange={(ev) => set({ isUnilateral: ev.target.checked })}
          />
          Unilateral
        </label>
      </div>

      <NumberStepper
        label="Tempo de execução por série (padrão nas fichas)"
        value={e.defaultExecSecondsPerSet}
        min={5}
        max={300}
        step={5}
        format={(v) => `${v} s`}
        onChange={(defaultExecSecondsPerSet) => set({ defaultExecSecondsPerSet })}
      />

      <TextField label="Técnica" multiline value={e.techniqueNotes} onChange={(techniqueNotes) => set({ techniqueNotes })} />

      <section>
        <h2 className="mb-1 text-sm text-zinc-400">Substitutos (para máquina ocupada)</h2>
        <ul className="mb-2 space-y-2">
          {e.substituteIds.map((id) => (
            <li key={id} className="flex items-center justify-between rounded-xl bg-zinc-900 pl-3">
              {nameOf(id)}
              <Button
                variant="ghost"
                aria-label={`Remover substituto ${nameOf(id)}`}
                onClick={() => set({ substituteIds: e.substituteIds.filter((s) => s !== id) })}
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
        <Button onClick={() => setPickingSub(true)}>+ Substituto</Button>
      </section>

      {errors.map((msg) => (
        <p key={msg} className="text-danger">
          {msg}
        </p>
      ))}

      <div className="flex gap-2 pt-2">
        {onRemove && (
          <Button variant="danger" onClick={() => onRemove(e)}>
            Excluir
          </Button>
        )}
        <Button type="submit" variant="primary" className="flex-1" disabled={errors.length > 0}>
          Salvar
        </Button>
      </div>
    </form>

      {/* Outside the form: Enter in the search box must not submit the exercise. */}
      {pickingSub && (
        <Sheet title="Escolher substituto" onClose={() => setPickingSub(false)}>
          <ExerciseBrowser
            exercises={library.filter((x) => x.id !== e.id && !e.substituteIds.includes(x.id))}
            onSelect={(x) => {
              set({ substituteIds: [...e.substituteIds, x.id] })
              setPickingSub(false)
            }}
          />
        </Sheet>
      )}
    </>
  )
}
