import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/Button'

const QUICK = ['Dor no ombro', 'Dor no cotovelo', 'Máquina ocupada', 'Banco ocupado', 'Pouca energia', 'Ótima execução']

interface Props {
  title: string
  initial: string
  onSave: (note: string) => void
  onClose: () => void
}

export function NoteSheet({ title, initial, onSave, onClose }: Props) {
  const [note, setNote] = useState(initial)
  const add = (text: string) => setNote((n) => (n.trim() ? `${n.trim()}; ${text}` : text))
  return (
    <Sheet title={`Nota — ${title}`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => add(q)} className="min-h-12 rounded-full bg-zinc-800 px-4">
            {q}
          </button>
        ))}
      </div>
      <label htmlFor="exercise-note" className="sr-only">
        Nota
      </label>
      <textarea
        id="exercise-note"
        rows={4}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-xl bg-zinc-800 p-3 text-base outline-none focus:ring-2 focus:ring-accent"
        placeholder="Ex.: dor no ombro na descida"
      />
      <div className="mt-3 flex gap-2">
        <Button className="flex-1" onClick={() => setNote('')}>
          Limpar
        </Button>
        <Button variant="primary" className="flex-1" onClick={() => onSave(note.trim())}>
          Salvar nota
        </Button>
      </div>
    </Sheet>
  )
}
