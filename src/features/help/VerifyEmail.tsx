import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { getCloud, refreshUser } from '../../cloud/accountFlow'

type State = 'idle' | 'busy' | 'sent' | 'notYet' | 'sendFailed' | 'checkFailed'

const MESSAGES: Partial<Record<State, string>> = {
  sent: 'Link enviado. Se não chegar em alguns minutos, olhe o spam.',
  notYet: 'Ainda não aparece confirmado. Abra o link do e-mail e toque de novo.',
  sendFailed: 'Não deu para enviar agora. Espere alguns minutos e tente de novo.',
  checkFailed: 'Não deu para conferir agora. Veja a internet e tente de novo.',
}

/** E-mail accounts confirm the address once: each account is a real person and the daily limit means something. */
export function VerifyEmail({ email }: { email: string | null }) {
  const [state, setState] = useState<State>('idle')

  async function send() {
    setState('busy')
    try {
      await getCloud().sendVerificationEmail()
      setState('sent')
    } catch {
      setState('sendFailed')
    }
  }

  async function check() {
    setState('busy')
    try {
      const user = await refreshUser()
      // Once confirmed, the help screen switches to the chat by itself.
      if (!user?.emailVerified) setState('notYet')
    } catch {
      setState('checkFailed')
    }
  }

  const message = MESSAGES[state]
  return (
    <div className="rounded-2xl bg-zinc-900 p-4">
      <p className="font-semibold">Confirme seu e-mail para usar o chat</p>
      <p className="mt-1 text-sm text-zinc-300">
        Toque em Enviar link: chega um e-mail para <span className="break-all">{email ?? 'o seu endereço'}</span>. Abra o
        link e volte aqui. É só uma vez.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="primary" disabled={state === 'busy'} onClick={() => void send()}>
          Enviar link
        </Button>
        <Button disabled={state === 'busy'} onClick={() => void check()}>
          Já confirmei
        </Button>
      </div>
      {message && (
        <p role="status" className="mt-2 text-sm text-zinc-300">
          {message}
        </p>
      )}
    </div>
  )
}
