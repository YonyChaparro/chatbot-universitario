import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ChatMessage } from '../../types/chat'
import { cn } from '../../utils'
import { ShineBorder } from '../ui/ShineBorder'

interface MessageBubbleProps {
  message: ChatMessage
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  if (message.status === 'sending') {
    return (
      <div className="flex justify-start">
        <div className="relative bg-canvas border border-hairline rounded-lg px-4 py-3 max-w-[85%]">
          <ShineBorder shineColor={['#0066cc', '#2997ff', '#0071e3']} duration={3} borderWidth={1.5} />
          <TypingDots />
        </div>
      </div>
    )
  }

  if (message.status === 'error') {
    return (
      <div className="flex justify-start">
        <div className="bg-error/5 border border-error/10 rounded-lg px-4 py-3 max-w-[85%]">
          <p className="text-caption text-error">
            {message.errorMessage ?? 'Hubo un problema procesando tu pregunta.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'relative rounded-lg px-4 py-3 max-w-[85%]',
          isUser
            ? 'bg-primary text-on-primary'
            : 'bg-canvas border border-hairline'
        )}
      >
        {/* Shine border on assistant messages only */}
        {!isUser && (
          <ShineBorder shineColor={['#0066cc', '#2997ff', '#0071e3']} duration={10} borderWidth={1} />
        )}

        {isUser ? (
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose-apple">
            <Markdown remarkPlugins={[remarkGfm]}>{message.content}</Markdown>
          </div>
        )}

        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 pt-2 border-t border-hairline flex flex-wrap gap-1.5">
            <span className="text-fine-print text-ink-muted-48">Fuentes:</span>
            {message.sources.map(source => (
              <span
                key={source}
                className="inline-block px-2 py-0.5 bg-canvas-parchment text-ink-muted-80 text-fine-print rounded-pill"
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

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-label="Escribiendo...">
      <span className="w-2 h-2 rounded-full bg-ink-muted-48 animate-pulse" />
      <span className="w-2 h-2 rounded-full bg-ink-muted-48 animate-pulse [animation-delay:150ms]" />
      <span className="w-2 h-2 rounded-full bg-ink-muted-48 animate-pulse [animation-delay:300ms]" />
    </span>
  )
}
