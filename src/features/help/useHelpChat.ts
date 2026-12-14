import { useEffect, useRef, useState } from 'react'
import { getCloud } from '../../cloud/accountFlow'
import { historyToSend, keepRecent, type ChatErrorCode, type ChatTurn } from '../../lib/chat'
import { sendChat } from './chatApi'
import { clearChat, readChat, writeChat } from './chatStorage'
import { loadAssistantContext } from './loadContext'

/** The question being answered (or that failed). It joins the conversation only once fully answered. */
export interface PendingTurn {
  question: string
  answer: string
  streaming: boolean
  error?: ChatErrorCode
  limit?: number
}

export function useHelpChat(uid: string, url: string) {
  const [turns, setTurns] = useState<ChatTurn[]>(() => readChat(uid))
  const [pending, setPending] = useState<PendingTurn | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const controller = useRef<AbortController | null>(null)

  // Leaving the screen stops the answer (it would be lost anyway).
  useEffect(() => () => controller.current?.abort(), [])

  function commit(next: ChatTurn[]) {
    const kept = keepRecent(next)
    setTurns(kept)
    writeChat(uid, kept)
  }

  async function ask(text: string) {
    const question = text.trim()
    if (!question || pending?.streaming) return
    const abort = new AbortController()
    controller.current = abort
    let answer = ''
    setPending({ question, answer, streaming: true })
    const fail = (error: ChatErrorCode, limit?: number) => setPending({ question, answer, streaming: false, error, limit })

    let token: string
    try {
      token = await getCloud().idToken()
    } catch {
      fail(navigator.onLine === false ? 'network' : 'auth')
      return
    }
    const outcome = await sendChat({
      url,
      token,
      messages: historyToSend(turns, question),
      context: await loadAssistantContext(),
      signal: abort.signal,
      onText: (piece) => {
        answer += piece
        setPending({ question, answer, streaming: true })
      },
      onRemaining: setRemaining,
    })

    if (outcome.ok) {
      commit([...turns, { role: 'user', content: question }, { role: 'assistant', content: outcome.cut ? `${answer}…` : answer }])
      setPending(null)
    } else if (outcome.code === 'stopped') {
      // Stopped by the person: what already arrived stays, marked as cut.
      if (answer) commit([...turns, { role: 'user', content: question }, { role: 'assistant', content: `${answer}… (interrompida)` }])
      setPending(null)
    } else {
      if (outcome.code === 'limit') setRemaining(0)
      fail(outcome.code, outcome.limit)
    }
  }

  return {
    turns,
    pending,
    remaining,
    ask: (text: string) => void ask(text),
    retry: () => pending && void ask(pending.question),
    stop: () => controller.current?.abort(),
    reset: () => {
      controller.current?.abort()
      setTurns([])
      setPending(null)
      clearChat(uid)
    },
  }
}
