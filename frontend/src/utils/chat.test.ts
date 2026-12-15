import { describe, it, expect } from 'vitest'
import { buildHistory, normalizeSources, HISTORY_MAX_TURNS } from './chat'
import type { ChatMessage } from '../types/chat'

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: crypto.randomUUID(),
  role: 'user',
  content: 'x',
  timestamp: 0,
  status: 'sent',
  ...over,
})

describe('normalizeSources', () => {
  it('keeps full labels without truncating long codes', () => {
    const code = 'AUX-2026-INGENIERIA-SISTEMAS-TUTORIAS-CON-INGENIO-0001'
    expect(normalizeSources([code])).toEqual([code])
  })

  it('removes duplicates and blank entries while keeping order', () => {
    expect(normalizeSources(['b', 'a', 'b', ' ', '', 'a ', 'c'])).toEqual(['b', 'a', 'c'])
  })

  it('returns an empty list for missing or malformed input', () => {
    expect(normalizeSources(undefined)).toEqual([])
    expect(normalizeSources(null)).toEqual([])
    expect(normalizeSources([42, null, 'ok'])).toEqual(['ok'])
  })
})

describe('buildHistory', () => {
  it('returns only role and content of completed messages', () => {
    const history = buildHistory([
      msg({ role: 'user', content: 'hola' }),
      msg({ role: 'assistant', content: 'buenas', sources: ['d'] }),
    ])
    expect(history).toEqual([
      { role: 'user', content: 'hola' },
      { role: 'assistant', content: 'buenas' },
    ])
  })

  it('drops a question together with its failed answer', () => {
    const history = buildHistory([
      msg({ role: 'user', content: 'a' }),
      msg({ role: 'assistant', content: '', status: 'error', errorMessage: 'x' }),
      msg({ role: 'user', content: 'b' }),
      msg({ role: 'assistant', content: 'ok' }),
    ])
    expect(history).toEqual([
      { role: 'user', content: 'b' },
      { role: 'assistant', content: 'ok' },
    ])
  })

  it('skips pending and empty messages', () => {
    const history = buildHistory([
      msg({ role: 'user', content: 'a' }),
      msg({ role: 'assistant', content: 'ok' }),
      msg({ role: 'user', content: '   ' }),
      msg({ role: 'user', content: 'pendiente' }),
      msg({ role: 'assistant', content: '', status: 'sending' }),
    ])
    expect(history).toEqual([
      { role: 'user', content: 'a' },
      { role: 'assistant', content: 'ok' },
    ])
  })

  it(`keeps only the last ${HISTORY_MAX_TURNS} messages`, () => {
    const many = Array.from({ length: 10 }, (_, i) =>
      msg({ role: i % 2 === 0 ? 'user' : 'assistant', content: `m${i}` })
    )
    const history = buildHistory(many)
    expect(history).toHaveLength(HISTORY_MAX_TURNS)
    expect(history[0].content).toBe('m4')
    expect(history[HISTORY_MAX_TURNS - 1].content).toBe('m9')
  })
})
