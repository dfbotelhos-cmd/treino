import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../components/ui/Button'
import { chatErrorText, MAX_QUESTION_CHARS } from '../../lib/chat'
import { useHelpChat } from './useHelpChat'
import { VerifyEmail } from './VerifyEmail'

const SUGGESTIONS = [
  'Como funciona a sugestão de carga?',
  'Por que minha meta de calorias é essa?',
  'O que é deload?',
  'Como faço backup dos meus dados?',
]

/** The help conversation: answers appear as they arrive, which matters on a slow connection. */
export function ChatView({ uid, url, online, email }: { uid: string; url: string; online: boolean; email: string | null }) {
  const { turns, pending, remaining, ask, retry, stop, reset } = useHelpChat(uid, url)
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const streaming = pending?.streaming ?? false

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' })
  }, [turns.length, pending?.question, pending?.error])

  const send = (question: string) => {
    if (!question.trim() || !online || streaming) return
    ask(question)
    setText('')
  }

  return (
    <section aria-label="Chat de ajuda">
      <div role="log" aria-live="polite" className="space-y-3">
        <Bubble from="assistant">
          Oi! Posso explicar qualquer parte do app e tirar dúvidas de treino e dieta.
          {turns.length === 0 && !pending && ' Por exemplo:'}
        </Bubble>
        {turns.length === 0 && !pending && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={!online}
                onClick={() => send(s)}
                className="min-h-12 rounded-full border border-zinc-700 px-4 py-2 text-left text-sm text-zinc-200 active:bg-zinc-800 disabled:opacity-40"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {turns.map((t, i) => (
          <Bubble key={i} from={t.role}>
            {t.content}
          </Bubble>
        ))}
        {pending && (
          <>
            <Bubble from="user">{pending.question}</Bubble>
            {(pending.answer || pending.streaming) && (
              <Bubble from="assistant" busy={pending.streaming}>
                {pending.answer || 'Pensando…'}
              </Bubble>
            )}
            {pending.error === 'unverified' ? (
              <VerifyEmail email={email} />
            ) : (
              pending.error && (
                <div role="alert" className="rounded-xl bg-warn/15 p-3 text-sm text-warn">
                  <p>{chatErrorText(pending.error, pending.limit)}</p>
                  {pending.error !== 'limit' && pending.error !== 'refusal' && (
                    <Button className="mt-2" disabled={!online} onClick={retry}>
                      Tentar de novo
                    </Button>
                  )}
                </div>
              )
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mt-4 bg-zinc-950 pt-2"
        onSubmit={(e) => {
          e.preventDefault()
          send(text)
        }}
      >
        {!online && <p className="mb-2 text-sm text-warn">Sem internet: o chat volta quando a conexão voltar.</p>}
        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="sr-only">Sua pergunta</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_QUESTION_CHARS}
              rows={2}
              placeholder="Escreva sua dúvida"
              className="block max-h-40 min-h-12 w-full resize-none rounded-xl bg-zinc-800 px-3 py-3 text-base"
            />
          </label>
          {streaming ? (
            <Button onClick={stop}>Parar</Button>
          ) : (
            <Button type="submit" variant="primary" disabled={!online || !text.trim()}>
              Enviar
            </Button>
          )}
        </div>
      </form>

      <p className="mt-3 text-xs text-zinc-400">
        O assistente vê suas mensagens e um resumo do seu plano (sem nome nem e-mail). Ele pode errar: na dúvida, fale
        com um profissional.{remaining !== null && ` Restam ${remaining} mensagens hoje.`}
      </p>
      {(turns.length > 0 || pending) && !streaming && (
        <Button variant="ghost" className="mt-2 w-full text-sm" onClick={reset}>
          Nova conversa
        </Button>
      )}
    </section>
  )
}

function Bubble({ from, busy, children }: { from: 'user' | 'assistant'; busy?: boolean; children: ReactNode }) {
  return from === 'user' ? (
    <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-accent/15 px-4 py-3 whitespace-pre-wrap text-zinc-50">
      <span className="sr-only">Você: </span>
      {children}
    </p>
  ) : (
    <p aria-busy={busy} className="max-w-[90%] rounded-2xl rounded-bl-md bg-zinc-800 px-4 py-3 whitespace-pre-wrap text-zinc-100">
      <span className="sr-only">Assistente: </span>
      {children}
    </p>
  )
}
