import { finishOnboarding, useAccount } from '../../cloud/accountFlow'
import { skipOnboarding } from '../../db/repos/plan'
import { AuthShell } from '../auth/AuthShell'
import { draftKey } from './draft'
import { OnboardingFlow } from './OnboardingFlow'

/** Right after creating the account (and agreeing to the privacy terms): the first questions. */
export function OnboardingScreen() {
  const uid = useAccount((s) => s.uid)
  return (
    <AuthShell title="Vamos montar seu plano">
      <OnboardingFlow
        storageKey={draftKey(uid)}
        skipLabel="Pular — manter o treino e a dieta atuais"
        onDone={finishOnboarding}
        onSkip={async () => {
          await skipOnboarding()
          finishOnboarding()
        }}
      />
    </AuthShell>
  )
}
