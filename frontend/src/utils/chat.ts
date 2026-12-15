import type { ChatMessage, ChatTurn } from '../types/chat'

/** Number of previous messages sent as context with each question. */
export const HISTORY_MAX_TURNS = 6

/**
 * Shown when the request never got an HTTP response (network failure or
 * timeout). It does not blame the user's connection.
 */
export const CHAT_NETWORK_ERROR_MESSAGE = 'No pude completar la consulta. Intenta de nuevo.'

/**
 * Returns the source labels exactly as the backend sent them, without
 * truncation, with blank entries and duplicates removed.
 */
export function normalizeSources(sources: readonly unknown[] | null | undefined): string[] {
  if (!Array.isArray(sources)) return []
  const seen = new Set<string>()
  const labels: string[] = []
  for (const raw of sources) {
    if (typeof raw !== 'string') continue
    const label = raw.trim()
    if (label === '' || seen.has(label)) continue
    seen.add(label)
    labels.push(label)
  }
  return labels
}

/**
 * Builds the `history` sent to the backend. Only complete question/answer
 * pairs are kept: a question whose answer failed or is still pending is left out.
 */
export function buildHistory(messages: readonly ChatMessage[]): ChatTurn[] {
  return messages
    .filter((m, i) => {
      if (m.status !== 'sent' || m.content.trim() === '') return false
      if (m.role === 'assistant') return true
      const answer = messages[i + 1]
      return answer?.role === 'assistant' && answer.status === 'sent'
    })
    .slice(-HISTORY_MAX_TURNS)
    .map(m => ({ role: m.role, content: m.content }))
}
