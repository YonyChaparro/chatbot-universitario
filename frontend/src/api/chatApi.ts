import { apiCall, type ApiResult } from './client'
import type { ChatRequest, ChatResponse, ChatTurn } from '../types/chat'

/**
 * Sends a question to POST /chat. `history` is only added to the body when
 * it is not empty, so the first question keeps the original request shape.
 */
export async function askQuestion(
  question: string,
  history: ChatTurn[] = [],
): Promise<ApiResult<ChatResponse>> {
  const body: ChatRequest = history.length > 0 ? { question, history } : { question }
  return apiCall<ChatResponse>({
    method: 'POST',
    path: '/chat',
    body,
  })
}
