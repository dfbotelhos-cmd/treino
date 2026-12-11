const OFFLINE = 'Sem conexão com a internet. Conecte-se e tente de novo.'

/** Firebase error codes → messages a user understands (pt-BR). */
const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Esse e-mail não parece válido.',
  'auth/missing-email': 'Digite seu e-mail.',
  'auth/missing-password': 'Digite sua senha.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'Senha incorreta.',
  'auth/user-not-found': 'Não existe conta com esse e-mail.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Toque em "Entrar".',
  'auth/weak-password': 'A senha precisa de pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': OFFLINE,
  'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
  'auth/cancelled-popup-request': 'A janela do Google foi fechada antes de terminar.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups ou use e-mail e senha.',
  'auth/operation-not-supported-in-this-environment':
    'Entrar com Google não funciona neste modo. Abra o app pelo navegador ou use e-mail e senha.',
  'auth/web-storage-unsupported':
    'Entrar com Google não funciona neste modo. Abra o app pelo navegador ou use e-mail e senha.',
  'auth/unauthorized-domain': 'Este endereço do app ainda não foi autorizado no Firebase.',
  'auth/operation-not-allowed': 'Esse jeito de entrar ainda não foi ativado no Firebase.',
  'auth/requires-recent-login': 'Por segurança, confirme sua identidade de novo.',
  'auth/user-mismatch': 'Use a mesma conta com que você entrou no app.',
}

export function authErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  const known = code ? MESSAGES[code] : undefined
  if (known) return known
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return OFFLINE
  return 'Algo deu errado. Tente de novo.'
}

/** Closing the Google window is a choice, not an error worth a red message. */
export function isUserCancel(error: unknown): boolean {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  return code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
}
