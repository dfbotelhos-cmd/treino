import { Link } from 'react-router'

/** No fichas yet: the way in to build them. */
export function BuildWorkoutCard() {
  return (
    <section className="mb-4 rounded-2xl bg-accent/10 p-4">
      <h2 className="text-lg font-semibold">Monte seu treino</h2>
      <p className="mt-1 text-zinc-300">
        Escolha como dividir a semana e os exercícios de cada ficha. Depois é só anotar carga e repetições em cada treino.
      </p>
      <Link
        to="/fichas/montar"
        className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-accent px-4 font-semibold text-zinc-950 active:bg-accent-strong"
      >
        Montar meu treino
      </Link>
    </section>
  )
}
