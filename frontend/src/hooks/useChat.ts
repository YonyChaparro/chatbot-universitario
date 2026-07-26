import { useState, useCallback } from 'react'
import type { ChatMessage } from '../types/chat'
import { askQuestion } from '../api/chatApi'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const sendMessage = useCallback(async (text: string) => {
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
    setIsLoading(true)

    const result = await askQuestion(text)

    setMessages(prev =>
      prev.map(m => {
        if (m.id !== assistantId) return m
        if (result.ok) {
          return {
            ...m,
            content: result.data.answer,
            sources: result.data.sources.length > 0 ? result.data.sources : undefined,
            status: 'sent' as const,
            timestamp: Date.now(),
          }
        }
        return {
          ...m,
          content: '',
          status: 'error' as const,
          errorMessage: result.error,
          timestamp: Date.now(),
        }
      })
    )
    setIsLoading(false)
  }, [])

  const clearHistory = useCallback(() => {
    setMessages([])
  }, [])

  return { messages, isLoading, sendMessage, clearHistory }
}
