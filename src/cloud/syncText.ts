import { plural } from '../lib/format'
import type { SyncStatus } from './syncRunner'

/** One line telling whether everything is safe in the cloud. */
export function syncText(sync: SyncStatus, pending: number): string {
  const waiting = pending > 0 ? `${plural(pending, 'alteração', 'alterações')} aguardando envio.` : ''
  switch (sync.state) {
    case 'syncing':
      return 'Sincronizando…'
    case 'offline':
      return `Sem internet. ${waiting || 'Tudo salvo neste aparelho.'}`.trim()
    case 'error':
      return `! Não deu para falar com a nuvem agora. ${waiting}`.trim()
    default:
      if (pending > 0) return waiting
      return sync.lastSyncAt
        ? `✓ Tudo salvo na nuvem (${new Date(sync.lastSyncAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}).`
        : '✓ Tudo salvo neste aparelho.'
  }
}
