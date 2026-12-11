import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button } from '../../components/ui/Button'
import { db } from '../../db/db'
import { signOutAccount, useAccount } from '../../cloud/accountFlow'
import { useSyncStatus } from '../../cloud/syncRunner'
import { syncText } from '../../cloud/syncText'
import { DeleteAccount } from './DeleteAccount'

/** Who is signed in, whether the cloud copy is up to date, sign out and delete. */
export function AccountSection() {
  const user = useAccount((s) => s.user)
  const sync = useSyncStatus()
  const pending = useLiveQuery(() => db.outbox.count(), [], 0)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function leave() {
    setBusy(true)
    try {
      await signOutAccount()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <p className="text-sm text-zinc-400">Conectado como</p>
      <p className="font-semibold break-all">{user?.email ?? 'carregando…'}</p>
      <p role="status" className={`mt-2 text-sm ${sync.state === 'error' ? 'text-warn' : 'text-zinc-300'}`}>
        {syncText(sync, pending)}
      </p>

      {deleting ? (
        <DeleteAccount onCancel={() => setDeleting(false)} />
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button disabled={busy} onClick={() => void leave()}>
            Sair
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => setDeleting(true)}>
            Apagar conta…
          </Button>
        </div>
      )}
      {pending > 0 && !deleting && (
        <p className="mt-2 text-sm text-zinc-400">
          Saindo, as alterações ficam guardadas neste aparelho e sobem quando você entrar de novo.
        </p>
      )}
    </>
  )
}
