import { useState, useCallback } from 'react'
import type { ChatMessage, ChatTurn } from '../types/chat'
import { askQuestion } from '../api/chatApi'
import { buildHistory, CHAT_NETWORK_ERROR_MESSAGE, normalizeSources } from '../utils/chat'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)

  /** Fills the assistant placeholder `assistantId` with the backend answer or an error. */
  const requestAnswer = useCallback(async (assistantId: string, question: string, history: ChatTurn[]) => {
    setIsLoading(true)
    const result = await askQuestion(question, history)

    setMessages(prev =>
      prev.map(m => {
        if (m.id !== assistantId) return m
        if (result.ok) {
          const sources = normalizeSources(result.data.sources)
          return {
            ...m,
            content: result.data.answer,
            sources: sources.length > 0 ? sources : undefined,
            status: 'sent' as const,
            errorMessage: undefined,
            timestamp: Date.now(),
          }
        }
        return {
          ...m,
          content: '',
          status: 'error' as const,
          // status 0 means no HTTP response, so the message must not blame the connection.
          errorMessage: result.status === 0 ? CHAT_NETWORK_ERROR_MESSAGE : result.error,
          timestamp: Date.now(),
        }
      })
    )
    setIsLoading(false)
  }, [])

  const sendMessage = useCallback(async (text: string) => {
    const history = buildHistory(messages)

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
      status: 'sent',
    }

    const assistantId = crypto.randomUUID()
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
      status: 'sending',
    }

    setMessages(prev => [...prev, userMsg, assistantPlaceholder])
    await requestAnswer(assistantId, text, history)
  }, [messages, requestAnswer])

  /**
   * Re-sends the question that produced the failed assistant message
   * `assistantId`. The user message is not duplicated.
   */
  const retryMessage = useCallback(async (assistantId: string) => {
    if (isLoading) return
    const index = messages.findIndex(m => m.id === assistantId)
    if (index < 1) return
    const failed = messages[index]
    const question = messages[index - 1]
    if (failed.status !== 'error' || question.role !== 'user') return

    const history = buildHistory(messages.slice(0, index - 1))
    setMessages(prev =>
      prev.map(m =>
        m.id === assistantId
          ? { ...m, content: '', status: 'sending' as const, errorMessage: undefined, timestamp: Date.now() }
          : m
      )
    )
    await requestAnswer(assistantId, question.content, history)
  }, [messages, isLoading, requestAnswer])

  const clearHistory = useCallback(() => {
    setMessages([])
  }, [])

  return { messages, isLoading, sendMessage, retryMessage, clearHistory }
}
