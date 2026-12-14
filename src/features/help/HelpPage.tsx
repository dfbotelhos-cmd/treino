import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAccount } from '../../cloud/accountFlow'
import { assistantUrl } from '../../cloud/config'
import { TOUR_STEPS } from '../../lib/tour'
import { useOnline } from '../../platform/useOnline'
import { startTour } from '../tour/tourStore'
import { ChatView } from './ChatView'
import { VerifyEmail } from './VerifyEmail'

/** The "?" of every screen: the tour again, and the help chat (needs an account and internet). */
export default function HelpPage() {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader title="Ajuda" subtitle="Tire dúvidas sobre o app, o treino e a dieta." help={false} />
      <Button
        className="mb-5 w-full"
        onClick={() => {
          startTour()
          void navigate(TOUR_STEPS[0]?.path ?? '/')
        }}
      >
        Ver o tour do app de novo
      </Button>
      <Chat />
    </>
  )
}

function Chat() {
  const uid = useAccount((s) => s.uid)
  const user = useAccount((s) => s.user)
  const online = useOnline()

  if (!uid) return <Notice>O chat de ajuda precisa de uma conta. Ele aparece aqui quando você entrar numa conta.</Notice>
  if (!assistantUrl) {
    return <Notice>O chat de ajuda ainda não foi ligado. Enquanto isso, o tour mostra cada parte do app.</Notice>
  }
  if (!user) {
    return <Notice>{online ? 'Conectando à sua conta…' : 'Sem internet: o chat volta quando a conexão voltar.'}</Notice>
  }
  if (!user.emailVerified) return <VerifyEmail email={user.email} />
  return <ChatView key={uid} uid={uid} url={assistantUrl} online={online} email={user.email} />
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-2xl bg-zinc-900 p-4 text-zinc-300">
      {children}
    </p>
  )
}
