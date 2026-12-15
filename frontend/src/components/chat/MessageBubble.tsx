import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage } from '../../types/chat'
import { normalizeSources } from '../../utils/chat'
import { Auri } from '../ui/Auri'
import FadeContent from '../ui/FadeContent'

interface MessageBubbleProps {
  message: ChatMessage
  /** Re-sends the question for a failed answer. Omit to hide the button. */
  onRetry?: () => void
  retryDisabled?: boolean
}

const AVATAR_SIZE = 64

export function MessageBubble({ message, onRetry, retryDisabled = false }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  if (message.status === 'sending') {
    return (
      <div className="flex justify-start items-start gap-3">
        <div className="flex-shrink-0">
          <Auri pose="thinking" size={AVATAR_SIZE} />
        </div>
        <div className="bubble-assistant px-5 py-4 rounded-[22px_22px_22px_6px]" role="status" aria-live="polite">
          <span className="inline-flex items-center gap-3">
            <span className="inline-flex gap-[5px]" aria-hidden="true">
              <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-3)]" style={{ animation: 'dot 1.3s ease-in-out infinite' }} />
              <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-2)]" style={{ animation: 'dot 1.3s ease-in-out infinite 0.18s' }} />
              <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-1)]" style={{ animation: 'dot 1.3s ease-in-out infinite 0.36s' }} />
            </span>
            <span className="text-sm text-[var(--color-bubble-muted)]">Auri está buscando en las convocatorias…</span>
          </span>
        </div>
      </div>
    )
  }

  if (message.status === 'error') {
    return (
      <div className="flex justify-start items-start gap-3">
        <div className="flex-shrink-0">
          <Auri pose="error" size={AVATAR_SIZE} />
        </div>
        <div className="bubble-assistant max-w-[82%] px-5 py-4 rounded-[22px_22px_22px_6px]">
          <p className="text-sm text-[var(--color-error-text)]">
            {message.errorMessage ?? 'Hubo un problema procesando tu pregunta.'}
          </p>
          {onRetry && (
            <button type="button" onClick={onRetry} disabled={retryDisabled} className="btn-retry mt-3">
              Reintentar
            </button>
          )}
        </div>
      </div>
    )
  }

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div
          className="max-w-[80%] px-[18px] py-[13px] rounded-[22px_22px_6px_22px] text-white text-[15.5px] leading-relaxed whitespace-pre-wrap"
          style={{
            background: 'linear-gradient(120deg, #2f6bff, #7c3aed, #22d3ee)',
            boxShadow: '0 10px 30px rgba(47, 107, 255, 0.3)',
          }}
        >
          {message.content}
        </div>
      </div>
    )
  }

  // Assistant message
  const sources = normalizeSources(message.sources)
  return (
    <div className="flex justify-start items-start gap-3">
      <div className="flex-shrink-0">
        <Auri pose="idle" size={AVATAR_SIZE} />
      </div>
      <div className="bubble-assistant max-w-[82%] px-6 py-5 rounded-[22px_22px_22px_6px]">
        <div className="prose-glass">
          <Markdown remarkPlugins={[remarkGfm]}>{message.content}</Markdown>
        </div>

        {sources.length > 0 && (
          <FadeContent
           
            effect="fade"
            stagger={0.06}
            duration={0.4}
            className="mt-3 pt-3 flex flex-wrap items-center gap-2"
            style={{ borderTop: '1px solid var(--color-glass-border)' }}
          >
            <span className="text-xs text-[var(--color-bubble-muted)]">Fuentes:</span>
            {sources.map(label => (
              <span key={label} className="source-chip">
                {label}
              </span>
            ))}
          </FadeContent>
        )}
      </div>
    </div>
  )
}
