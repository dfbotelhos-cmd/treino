export function ComingSoon({ phase, children }: { phase: number; children: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-700 p-4 text-zinc-400">
      <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Fase {phase}</p>
      <p className="mt-1">{children}</p>
    </div>
  )
}
