import { describe, it, expect, vi, afterEach } from 'vitest'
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
