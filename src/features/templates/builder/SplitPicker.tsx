import type { ReactNode } from 'react'
import { Button } from '../../../components/ui/Button'
import { MAX_FICHAS, MAX_NAME_LENGTH, presetForDays, SPLIT_PRESETS, type SplitPresetId } from '../../../lib/builder'

export type SplitChoice = SplitPresetId | 'custom'

interface Props {
  choice: SplitChoice
  customNames: string[]
  trainingDays: number
  onChoice: (choice: SplitChoice) => void
  onCustomNames: (names: string[]) => void
}

/** Ready-made splits (names only: the exercises are the person's) or "Do meu jeito" with their own names. */
export function SplitPicker({ choice, customNames, trainingDays, onChoice, onCustomNames }: Props) {
  const suggested = presetForDays(trainingDays)
  return (
    <div role="radiogroup" aria-label="Como dividir" className="space-y-2">
      {SPLIT_PRESETS.map((p) => (
        <Option key={p.id} checked={choice === p.id} onClick={() => onChoice(p.id)}>
          <span className="flex items-center gap-2 font-semibold">
            {p.label}
            {p.id === suggested && (
              <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent">
                Sugestão para {trainingDays} {trainingDays === 1 ? 'dia' : 'dias'}
              </span>
            )}
          </span>
          <span className="block text-sm text-zinc-400">{p.goodFor}</span>
        </Option>
      ))}
      <Option checked={choice === 'custom'} onClick={() => onChoice('custom')}>
        <span className="block font-semibold">Do meu jeito</span>
        <span className="block text-sm text-zinc-400">Você escolhe quantas fichas e o nome de cada uma.</span>
      </Option>

      {choice === 'custom' && (
        <div className="space-y-2 rounded-xl bg-zinc-900 p-3">
          {customNames.map((name, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                aria-label={`Nome da ficha ${i + 1}`}
                placeholder={`Ficha ${i + 1}`}
                onChange={(e) => onCustomNames(customNames.map((n, j) => (j === i ? e.target.value : n)))}
                className="min-h-12 min-w-0 flex-1 rounded-xl bg-zinc-800 px-3 text-base"
              />
              <Button
                aria-label={`Tirar a ficha ${i + 1}`}
                disabled={customNames.length === 1}
                onClick={() => onCustomNames(customNames.filter((_, j) => j !== i))}
              >
                ✕
              </Button>
            </div>
          ))}
          <Button
            className="w-full"
            disabled={customNames.length >= MAX_FICHAS}
            onClick={() => onCustomNames([...customNames, ''])}
          >
            + Mais uma ficha
          </Button>
        </div>
      )}
    </div>
  )
}

function Option({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      className={`block min-h-12 w-full rounded-xl px-4 py-3 text-left ${
        checked ? 'bg-accent/15 ring-2 ring-accent' : 'bg-zinc-900 active:bg-zinc-800'
      }`}
    >
      {children}
    </button>
  )
}
