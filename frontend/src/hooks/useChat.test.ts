import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useChat } from './useChat'

vi.mock('../api/chatApi', () => ({
  askQuestion: vi.fn(),
}))

import { askQuestion } from '../api/chatApi'
const mockAskQuestion = vi.mocked(askQuestion)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useChat', () => {
  it('starts with empty messages and not loading', () => {
    const { result } = renderHook(() => useChat())
    expect(result.current.messages).toEqual([])
    expect(result.current.isLoading).toBe(false)
  })

  it('adds user and assistant messages on sendMessage', async () => {
    mockAskQuestion.mockResolvedValue({
      ok: true,
      data: { answer: 'Respuesta del bot', sources: ['doc-1'] },
    })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Hola')
    })

    expect(result.current.messages).toHaveLength(2)
    expect(result.current.messages[0].role).toBe('user')
    expect(result.current.messages[0].content).toBe('Hola')
    expect(result.current.messages[0].status).toBe('sent')

    expect(result.current.messages[1].role).toBe('assistant')
    expect(result.current.messages[1].content).toBe('Respuesta del bot')
    expect(result.current.messages[1].sources).toEqual(['doc-1'])
    expect(result.current.messages[1].status).toBe('sent')
  })

  it('handles API error gracefully', async () => {
    mockAskQuestion.mockResolvedValue({
      ok: false,
      status: 500,
      error: 'Error interno',
    })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Test')
    })

    expect(result.current.messages).toHaveLength(2)
    expect(result.current.messages[1].status).toBe('error')
    expect(result.current.messages[1].errorMessage).toBe('Error interno')
  })

  it('clears history', async () => {
    mockAskQuestion.mockResolvedValue({
      ok: true,
      data: { answer: 'x', sources: [] },
    })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Hola')
    })
    expect(result.current.messages).toHaveLength(2)

    act(() => {
      result.current.clearHistory()
    })
    expect(result.current.messages).toEqual([])
  })

  it('sets isLoading during request', async () => {
    let resolvePromise!: (v: any) => void
    mockAskQuestion.mockReturnValue(new Promise(res => { resolvePromise = res }))

    const { result } = renderHook(() => useChat())

    act(() => {
      result.current.sendMessage('Test')
    })

    // isLoading should be true while waiting
    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      resolvePromise({ ok: true, data: { answer: 'done', sources: [] } })
    })

    expect(result.current.isLoading).toBe(false)
  })
})

describe('useChat history, network errors and retry', () => {
  beforeEach(() => {
    mockAskQuestion.mockReset()
  })

  it('sends the previous completed turns as history with the next question', async () => {
    mockAskQuestion
      .mockResolvedValueOnce({ ok: true, data: { answer: 'Primera respuesta', sources: [] } })
      .mockResolvedValueOnce({ ok: true, data: { answer: 'Segunda respuesta', sources: [] } })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Pregunta 1')
    })
    await act(async () => {
      await result.current.sendMessage('Pregunta 2')
    })

    expect(mockAskQuestion).toHaveBeenNthCalledWith(1, 'Pregunta 1', [])
    expect(mockAskQuestion).toHaveBeenNthCalledWith(2, 'Pregunta 2', [
      { role: 'user', content: 'Pregunta 1' },
      { role: 'assistant', content: 'Primera respuesta' },
    ])
  })

  it('maps a network failure (status 0) to the honest message without blaming the connection', async () => {
    mockAskQuestion.mockResolvedValue({
      ok: false,
      status: 0,
      error: 'No se pudo conectar. Revisa tu conexión a internet.',
    })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('Hola')
    })

    expect(result.current.messages[1].status).toBe('error')
    expect(result.current.messages[1].errorMessage).toBe('No pude completar la consulta. Intenta de nuevo.')
  })

  it('retry re-sends the same question and replaces the error with the answer, without duplicating the user message', async () => {
    mockAskQuestion
      .mockResolvedValueOnce({ ok: false, status: 0, error: 'x' })
      .mockResolvedValueOnce({ ok: true, data: { answer: 'Respuesta tras reintento', sources: ['doc-9'] } })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('¿Hay becas?')
    })
    const errorId = result.current.messages[1].id

    await act(async () => {
      await result.current.retryMessage(errorId)
    })

    expect(mockAskQuestion).toHaveBeenNthCalledWith(2, '¿Hay becas?', [])
    expect(result.current.messages).toHaveLength(2)
    expect(result.current.messages[0].content).toBe('¿Hay becas?')
    expect(result.current.messages[1].id).toBe(errorId)
    expect(result.current.messages[1].status).toBe('sent')
    expect(result.current.messages[1].content).toBe('Respuesta tras reintento')
    expect(result.current.messages[1].sources).toEqual(['doc-9'])
  })

  it('deduplicates and drops empty sources, and leaves sources undefined when none remain', async () => {
    mockAskQuestion
      .mockResolvedValueOnce({ ok: true, data: { answer: 'a', sources: ['doc-1', 'doc-1', '  ', 'doc-2'] } })
      .mockResolvedValueOnce({ ok: true, data: { answer: 'b', sources: ['', '   '] } })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('uno')
    })
    expect(result.current.messages[1].sources).toEqual(['doc-1', 'doc-2'])

    await act(async () => {
      await result.current.sendMessage('dos')
    })
    expect(result.current.messages[3].sources).toBeUndefined()
  })

  it('excludes failed turns from history', async () => {
    mockAskQuestion
      .mockResolvedValueOnce({ ok: false, status: 500, error: 'Error interno' })
      .mockResolvedValueOnce({ ok: true, data: { answer: 'ok', sources: [] } })

    const { result } = renderHook(() => useChat())

    await act(async () => {
      await result.current.sendMessage('falla')
    })
    await act(async () => {
      await result.current.sendMessage('siguiente')
    })

    expect(mockAskQuestion).toHaveBeenLastCalledWith('siguiente', [])
  })
})
