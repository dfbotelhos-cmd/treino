import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { acceptConsent, signOutAccount } from '../../cloud/accountFlow'
import { CONSENT_VERSION } from '../../cloud/consent'
import { db } from '../../db/db'
import { AuthShell } from './AuthShell'

const POINTS: { title: string; text: string }[] = [
  {
    title: 'O que fica guardado',
    text: 'Seus treinos, cargas e repetições, pesagens, o que você marca da dieta e seus ajustes. Se você responder às perguntas iniciais, também idade, altura, metas, preferências, alergias e restrições alimentares.',
  },
  {
    title: 'Para quê',
    text: 'Só para montar e acompanhar o seu treino e a sua dieta. Nada é vendido e não há anúncios.',
  },
  {
    title: 'Onde fica',
    text: 'Neste aparelho e numa cópia na nuvem (Google Firebase) ligada à sua conta, para você não perder nada e poder usar em outro aparelho. Só a sua conta acessa esses dados.',
  },
  {
    title: 'Assistente com IA',
    text: 'O chat de ajuda (o ? no alto das telas) usa a IA Claude, da empresa Anthropic (EUA). Só quando você manda uma pergunta, ela e um resumo do seu plano (idade, peso, metas, treinos, alergias e restrições; sem nome nem e-mail) passam pelo servidor do app na Cloudflare e vão para a Anthropic, que escreve a resposta. A conversa fica só neste aparelho; o servidor guarda apenas quantas mensagens a conta mandou no dia, por 2 dias.',
  },
  {
    title: 'Dados de saúde',
    text: 'Peso, medidas e alergias são dados sensíveis pela LGPD. Eles só são usados para o seu plano.',
  },
  {
    title: 'Seus direitos',
    text: 'Você pode ver e exportar tudo (Ajustes → Dados), corrigir o que quiser e apagar a conta com todos os dados quando quiser (Ajustes → Conta).',
  },
  {
    title: 'Não é orientação médica',
    text: 'O app não substitui médico, nutricionista ou educador físico. Na dúvida, procure um profissional.',
  },
]

/** LGPD: weight and allergies are health data, so the app asks before collecting them. */
export function ConsentScreen() {
  const [agreed, setAgreed] = useState(false)
  const [ageOk, setAgeOk] = useState(false)
  const [busy, setBusy] = useState(false)
  // Someone who agreed to an older text sees what changed.
  const agreedBefore = useLiveQuery(() => db.profile.get('me').then((p) => p?.consentVersion ?? 0), [], 0)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Seus dados" subtitle="Antes de começar, veja como o app cuida das suas informações.">
      {agreedBefore > 0 && agreedBefore < CONSENT_VERSION && (
        <p role="status" className="mb-3 rounded-xl bg-accent/15 p-3 text-sm text-zinc-100">
          <span className="font-semibold">O que mudou:</span> agora há um chat de ajuda com IA (item Assistente com IA).
          Leia e aceite de novo para continuar.
        </p>
      )}
      <ul className="space-y-3">
        {POINTS.map((p) => (
          <li key={p.title} className="rounded-xl bg-zinc-900 p-3">
            <p className="font-semibold">{p.title}</p>
            <p className="mt-1 text-sm text-zinc-300">{p.text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-2">
        <Check checked={agreed} onChange={setAgreed}>
          Li e concordo com o uso dos meus dados descrito acima.
        </Check>
        <Check checked={ageOk} onChange={setAgeOk}>
          Tenho 18 anos ou mais — ou tenho menos de 18 e meu pai, mãe ou responsável leu e concorda.
        </Check>
      </div>

      <Button variant="primary" className="mt-4 w-full" disabled={!agreed || !ageOk || busy} onClick={() => void run(acceptConsent)}>
        Continuar
      </Button>
      <Button variant="ghost" className="mt-2 w-full text-sm" disabled={busy} onClick={() => void run(signOutAccount)}>
        Não concordo — sair
      </Button>
    </AuthShell>
  )
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl bg-zinc-900 p-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-accent)]"
      />
      <span>{children}</span>
    </label>
  )
}
