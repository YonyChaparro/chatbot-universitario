import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage } from '../../types/chat'
import { Auri } from '../ui/Auri'

interface MessageBubbleProps {
  message: ChatMessage
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  if (message.status === 'sending') {
    return (
      <div className="flex justify-start items-end gap-2.5 animate-rise">
        <div className="flex-shrink-0 mb-1">
          <Auri pose="thinking" size={72} />
        </div>
        <div
          className="px-5 py-4 rounded-[22px_22px_22px_6px]"
          style={{
            background: 'linear-gradient(var(--color-glass), var(--color-glass)) padding-box, linear-gradient(120deg, #2f6bff, #7c3aed, #22d3ee) border-box',
            border: '1px solid transparent',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          }}
        >
          <span className="inline-flex gap-[5px]">
            <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-3)]" style={{ animation: 'dot 1.3s ease-in-out infinite' }} />
            <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-2)]" style={{ animation: 'dot 1.3s ease-in-out infinite 0.18s' }} />
            <span className="w-[7px] h-[7px] rounded-full bg-[var(--color-accent-1)]" style={{ animation: 'dot 1.3s ease-in-out infinite 0.36s' }} />
          </span>
        </div>
      </div>
    )
  }

  if (message.status === 'error') {
    return (
      <div className="flex justify-start items-end gap-2.5 animate-rise">
        <div className="flex-shrink-0 mb-1">
          <Auri pose="error" size={72} />
        </div>
        <div className="max-w-[82%] px-5 py-4 rounded-[22px_22px_22px_6px] glass-card">
          <p className="text-sm text-[var(--color-error)]">
            {message.errorMessage ?? 'Hubo un problema procesando tu pregunta.'}
          </p>
        </div>
      </div>
    )
  }

  if (isUser) {
    return (
      <div className="flex justify-end animate-rise">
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
  return (
    <div className="flex justify-start items-end gap-2.5 animate-rise">
      <div className="flex-shrink-0 mb-1">
        <Auri pose="idle" size={72} />
      </div>
      <div
        className="max-w-[82%] px-6 py-5 rounded-[22px_22px_22px_6px]"
        style={{
          background: 'linear-gradient(var(--color-glass), var(--color-glass)) padding-box, linear-gradient(120deg, #2f6bff, #7c3aed, #22d3ee) border-box',
          border: '1px solid transparent',
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
          boxShadow: 'inset 0 1px 0 var(--color-glass-highlight), 0 14px 40px rgba(0,0,0,0.3)',
        }}
      >
        <div className="prose-glass">
          <Markdown remarkPlugins={[remarkGfm]}>{message.content}</Markdown>
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="mt-3 pt-3 flex flex-wrap items-center gap-[7px]" style={{ borderTop: '1px solid var(--color-glass-border)' }}>
            <span className="text-xs text-[var(--color-text-faint)]">Fuentes:</span>
            {message.sources.map(source => (
              <span
                key={source}
                className="px-2.5 py-[3px] rounded-full text-xs font-medium text-[var(--color-text-muted)]"
                style={{ background: 'var(--color-field)', border: '1px solid var(--color-glass-border)' }}
              >
                {source}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
