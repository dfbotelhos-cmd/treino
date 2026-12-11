import { App } from '../../app/App'
import { useAccount } from '../../cloud/accountFlow'
import { Splash } from './AuthShell'
import { ConsentScreen } from './ConsentScreen'
import { LegacyDataScreen } from './LegacyDataScreen'
import { LoginScreen } from './LoginScreen'

/** Decides what opens: the app, or the login / privacy / old-data screens before it. */
export function AppGate() {
  const screen = useAccount((s) => s.screen)
  const uid = useAccount((s) => s.uid)
  switch (screen.kind) {
    case 'local':
      return <App />
    case 'ready':
      // A new key per account: every screen re-reads from that account's database.
      return <App key={uid} />
    case 'loading':
      return <Splash message={screen.message} />
    case 'error':
      return <Splash message={screen.message} onRetry={() => window.location.reload()} />
    case 'signedOut':
      return <LoginScreen key={screen.notice ?? ''} notice={screen.notice} />
    case 'legacy':
      return <LegacyDataScreen summary={screen.summary} />
    case 'consent':
      return <ConsentScreen />
  }
}
