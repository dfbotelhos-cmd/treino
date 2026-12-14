import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { useAccount } from '../../cloud/accountFlow'
import { db } from '../../db/db'
import { AuthShell } from '../auth/AuthShell'
import { draftKey } from './draft'
import { OnboardingFlow } from './OnboardingFlow'

/** "Refazer perguntas" (Ajustes): the same bot, starting from the last answers. Cancel changes nothing. */
export function RedoQuestionsPage() {
  const uid = useAccount((s) => s.uid)
  const navigate = useNavigate()
  // undefined while loading; null when there were never answers.
  const saved = useLiveQuery(async () => (await db.profile.get('me'))?.answers ?? null, [])
  if (saved === undefined) return null
  return (
    <AuthShell title="Refazer perguntas">
      <OnboardingFlow
        storageKey={draftKey(uid)}
        initial={saved ?? undefined}
        skipLabel="Cancelar — manter como está"
        onDone={() => void navigate('/', { replace: true })}
        onSkip={() => void navigate('/ajustes', { replace: true })}
      />
    </AuthShell>
  )
}
