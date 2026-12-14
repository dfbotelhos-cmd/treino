import { describe, expect, it } from 'vitest'
import { chatErrorText, historyToSend, keepRecent, MAX_KEPT_TURNS, splitLines, type ChatTurn } from './chat'

const u = (content: string): ChatTurn => ({ role: 'user', content })
const a = (content: string): ChatTurn => ({ role: 'assistant', content })

describe('help chat', () => {
  it('sends recent pairs and the new question, alternating', () => {
    expect(historyToSend([], 'oi')).toEqual([u('oi')])
    expect(historyToSend([u('1'), a('r1')], '2')).toEqual([u('1'), a('r1'), u('2')])
    // Old or odd data never breaks the alternation the server requires.
    expect(historyToSend([a('solta'), u('1'), u('repetida'), a('r1'), u('sem resposta')], '2')).toEqual([u('1'), a('r1'), u('2')])
    const many = Array.from({ length: 30 }, (_, i) => (i % 2 ? a(`r${i}`) : u(`p${i}`)))
    const sent = historyToSend(many, 'nova')
    expect(sent).toHaveLength(13)
    expect(sent[0]).toEqual(u('p18'))
  })

  it('keeps whole pairs on the phone', () => {
    const many = Array.from({ length: MAX_KEPT_TURNS + 6 }, (_, i) => (i % 2 ? a(`r${i}`) : u(`p${i}`)))
    const kept = keepRecent(many)
    expect(kept).toHaveLength(MAX_KEPT_TURNS)
    expect(kept[0]?.role).toBe('user')
    expect(keepRecent([u('1'), a('r')])).toEqual([u('1'), a('r')])
  })

  it('reads the answer line by line, waiting for unfinished lines', () => {
    const first = splitLines('{"t":"meta","remaining":3}\n{"t":"text","v":"Ol')
    expect(first).toEqual({ lines: [{ t: 'meta', remaining: 3 }], rest: '{"t":"text","v":"Ol' })
    const second = splitLines(`${first.rest}á"}\nlixo\n{"t":"done","cut":false}\n`)
    expect(second).toEqual({ lines: [{ t: 'text', v: 'Olá' }, { t: 'done', cut: false }], rest: '' })
  })

  it('explains every failure in plain words', () => {
    expect(chatErrorText('limit', 20)).toBe('Você já usou as 20 mensagens de hoje. Amanhã tem mais.')
    expect(chatErrorText('network')).toContain('internet')
  })
})
