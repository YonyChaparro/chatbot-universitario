export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: number
  status: 'sending' | 'sent' | 'error'
  errorMessage?: string
}

/** One previous turn sent to the backend as conversation context. */
export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  question: string
  /** Optional. Older backends ignore it. */
  history?: ChatTurn[]
}

export interface ChatResponse {
  answer: string
  sources: string[]
}

export interface ApiError {
  error: string
}
