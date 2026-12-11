import { useId, useState } from 'react'
import { TextField } from '../../components/ui/TextField'
import { deleteAccount, getCloud, useAccount } from '../../cloud/accountFlow'
import { authErrorMessage, isUserCancel } from '../../cloud/authErrors'

/**
 * LGPD: anyone can erase everything. Confirming with the password (or Google) is both the
 * "are you sure" and the fresh login Firebase requires to delete an account.
 */
export function DeleteAccount({ onCancel }: { onCancel: () => void }) {
  const titleId = useId()
  const descId = useId()
  const user = useAccount((s) => s.user)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const usesPassword = user?.providers.includes('password') ?? false
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      const cloud = getCloud()
      if (usesPassword) await cloud.reauthPassword(password)
      else await cloud.reauthGoogle()
      await deleteAccount()
    } catch (e) {
      if (!isUserCancel(e)) setError(authErrorMessage(e))
      setBusy(false)
    }
  }

  return (
    <div role="alertdialog" aria-labelledby={titleId} aria-describedby={descId} className="mt-3 rounded-xl bg-zinc-950 p-3 ring-1 ring-danger/40">
      <p id={titleId} className="font-semibold">
        Apagar sua conta?
      </p>
      <div id={descId} className="mt-1 space-y-1 text-sm text-zinc-300">
        <p>
          Apaga para sempre seus treinos, pesagens, dieta, respostas e a própria conta — na nuvem e neste aparelho.
        </p>
        <p className="text-warn">! Não dá para desfazer. Para guardar uma cópia, salve um backup em Dados antes.</p>
        {offline && <p className="text-warn">! Conecte-se à internet para apagar a conta.</p>}
      </div>

      {usesPassword && (
        <div className="mt-3">
          <TextField
            label="Digite sua senha para confirmar"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          ⚠ {error}
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" autoFocus onClick={onCancel} disabled={busy} className="min-h-12 rounded-xl bg-zinc-700 font-semibold">
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => void confirm()}
          disabled={busy || offline || (usesPassword && !password)}
          className="min-h-12 rounded-xl bg-danger px-2 font-semibold text-zinc-950 disabled:opacity-40"
        >
          {busy ? 'Apagando…' : usesPassword ? 'Apagar para sempre' : 'Confirmar com Google e apagar'}
        </button>
      </div>
    </div>
  )
}
