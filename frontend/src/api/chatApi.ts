import { apiCall, type ApiResult } from './client'
import type { ChatResponse } from '../types/chat'

export async function askQuestion(question: string): Promise<ApiResult<ChatResponse>> {
  return apiCall<ChatResponse>({
    method: 'POST',
    path: '/chat',
    body: { question },
  })
}
