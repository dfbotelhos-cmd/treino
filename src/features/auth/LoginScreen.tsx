import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { getCloud } from '../../cloud/accountFlow'
import { authErrorMessage, isUserCancel } from '../../cloud/authErrors'
import { AuthShell } from './AuthShell'

type Mode = 'signIn' | 'signUp'

/** Login with e-mail or Google. Needed once per device: afterwards the app opens straight in. */
export function LoginScreen({ notice }: { notice?: string }) {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState(notice ?? '')

  async function attempt(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await action()
    } catch (e) {
      if (!isUserCancel(e)) setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const cloud = getCloud()
    const address = email.trim()
    void attempt(() => (mode === 'signIn' ? cloud.signInEmail(address, password) : cloud.signUpEmail(address, password)))
  }

  function forgot() {
    const address = email.trim()
    if (!address) {
      setError('Digite seu e-mail acima e toque de novo em "Esqueci minha senha".')
      return
    }
    void attempt(async () => {
      await getCloud().resetPassword(address)
      setInfo(`Enviamos um link para ${address} criar uma senha nova. Veja também a caixa de spam.`)
    })
  }

  const offline = typeof navigator !== 'undefined' && navigator.onLine === false

  return (
    <AuthShell title="Entrar" subtitle="Seu treino e sua evolução, salvos na sua conta.">
      {info && (
        <p role="status" className="mb-4 rounded-xl bg-zinc-900 p-3 text-sm text-zinc-200">
          ✓ {info}
        </p>
      )}
      {offline && (
        <p className="mb-4 rounded-xl bg-zinc-900 p-3 text-sm text-warn">
          ! Você está sem internet. Para entrar pela primeira vez neste aparelho, conecte-se.
        </p>
      )}

      <Button variant="secondary" className="w-full font-semibold" disabled={busy} onClick={() => void attempt(() => getCloud().signInGoogle())}>
        <span aria-hidden="true" className="text-lg font-bold">G</span> Entrar com Google
      </Button>

      <p className="my-5 text-center text-sm text-zinc-400">ou com e-mail</p>

      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-zinc-900 p-1" role="group" aria-label="Tenho conta?">
        {(['signIn', 'signUp'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              setError('')
            }}
            className={`min-h-12 rounded-lg text-sm font-semibold ${mode === m ? 'bg-zinc-700 text-zinc-50' : 'text-zinc-400'}`}
          >
            {m === 'signIn' ? 'Já tenho conta' : 'Criar conta'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3" noValidate>
        <TextField label="E-mail" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <TextField
          label={mode === 'signUp' ? 'Crie uma senha (mínimo 6 caracteres)' : 'Senha'}
          type="password"
          autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
          value={password}
          onChange={setPassword}
        />
        {error && (
          <p role="alert" className="text-sm text-danger">
            ⚠ {error}
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'signIn' ? 'Entrar' : 'Criar conta'}
        </Button>
      </form>

      {mode === 'signIn' && (
        <Button variant="ghost" className="mt-2 w-full text-sm" disabled={busy} onClick={forgot}>
          Esqueci minha senha
        </Button>
      )}

      <p className="mt-6 text-sm text-zinc-400">
        Depois de entrar uma vez, o app abre direto neste aparelho, mesmo sem internet.
      </p>
    </AuthShell>
  )
}
