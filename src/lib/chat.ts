/* Help chat: what goes to the server and how its answer comes back. Mirrors worker/src/request.ts. */

export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export type ChatErrorCode = 'busy' | 'unavailable' | 'refusal' | 'network' | 'limit' | 'auth' | 'unverified' | 'invalid'

/** One line of the server's answer. */
export type StreamLine =
  | { t: 'meta'; remaining: number }
  | { t: 'text'; v: string }
  | { t: 'done'; cut: boolean }
  | { t: 'error'; code: ChatErrorCode }

export const MAX_QUESTION_CHARS = 2000
/** Turns sent with each question: enough for follow-ups, and keeps each message cheap. */
const MAX_SENT_TURNS = 12
const MAX_ANSWER_CHARS = 8000
/** Turns kept on the phone. */
export const MAX_KEPT_TURNS = 40

/** The recent conversation plus the new question, always alternating and starting with the person. */
export function historyToSend(turns: readonly ChatTurn[], question: string): ChatTurn[] {
  const out: ChatTurn[] = []
  for (const turn of turns.slice(-MAX_SENT_TURNS)) {
    const expected = out.length % 2 === 0 ? 'user' : 'assistant'
    if (turn.role !== expected) continue
    const max = turn.role === 'user' ? MAX_QUESTION_CHARS : MAX_ANSWER_CHARS
    out.push({ role: turn.role, content: turn.content.slice(0, max) })
  }
  if (out.length % 2 === 1) out.pop()
  out.push({ role: 'user', content: question.slice(0, MAX_QUESTION_CHARS) })
  return out
}

/** Question and answer pairs, newest kept. */
export function keepRecent(turns: readonly ChatTurn[]): ChatTurn[] {
  const start = Math.max(0, turns.length - MAX_KEPT_TURNS)
  return turns.slice(start % 2 === turns.length % 2 ? start : start + 1)
}

/** Splits what arrived so far into complete lines; an unfinished line waits for the next piece. */
export function splitLines(buffer: string): { lines: StreamLine[]; rest: string } {
  const parts = buffer.split('\n')
  const rest = parts.pop() ?? ''
  const lines: StreamLine[] = []
  for (const part of parts) {
    if (!part.trim()) continue
    try {
      const line = JSON.parse(part) as StreamLine
      if (line && typeof line === 'object' && typeof line.t === 'string') lines.push(line)
    } catch {
      // A broken line is skipped; the end of the stream tells whether the answer finished.
    }
  }
  return { lines, rest }
}

export function chatErrorText(code: ChatErrorCode, limit?: number): string {
  switch (code) {
    case 'busy':
      return 'O assistente está ocupado agora. Tente de novo em alguns minutos.'
    case 'unavailable':
      return 'O assistente está fora do ar no momento. Tente mais tarde.'
    case 'refusal':
      return 'Não posso ajudar com esse pedido. Pergunte de outro jeito, sobre o app, o treino ou a dieta.'
    case 'network':
      return 'A conexão caiu. Confira a internet e tente de novo.'
    case 'limit':
      return `Você já usou ${limit ? `as ${limit} mensagens` : 'as mensagens'} de hoje. Amanhã tem mais.`
    case 'auth':
      return 'Sua sessão expirou. Saia da conta e entre de novo (Ajustes → Conta).'
    case 'unverified':
      return 'Confirme seu e-mail para usar o assistente.'
    case 'invalid':
      return 'Não consegui enviar essa conversa. Toque em Nova conversa e tente de novo.'
  }
}
