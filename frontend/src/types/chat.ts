export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: number
  status: 'sending' | 'sent' | 'error'
  errorMessage?: string
}

export interface ChatRequest {
  question: string
}

export interface ChatResponse {
  answer: string
  sources: string[]
}

export interface ApiError {
  error: string
}
