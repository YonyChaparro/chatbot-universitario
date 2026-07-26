import { useRef, useEffect } from 'react'
import { useChat } from '../hooks/useChat'
import { MessageBubble } from '../components/chat/MessageBubble'
import { ChatInput } from '../components/chat/ChatInput'

export function ChatPage() {
  const { messages, isLoading, sendMessage, clearHistory } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex flex-col h-dvh bg-canvas-parchment">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-canvas border-b border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <span className="text-on-primary text-fine-print font-semibold">UN</span>
          </div>
          <h1 className="text-tagline text-ink">Asistente UNAL</h1>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearHistory}
            className="text-caption text-primary active-scale cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </header>

      {/* Messages area */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          {messages.length === 0 && <WelcomeMessage />}
          {messages.map(msg => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Input area */}
      <div className="max-w-3xl mx-auto w-full">
        <ChatInput onSend={sendMessage} disabled={isLoading} />
      </div>
    </div>
  )
}

function WelcomeMessage() {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <span className="text-display-lg text-primary">🎓</span>
      </div>
      <h2 className="text-lead text-ink mb-2">¡Hola!</h2>
      <p className="text-body text-ink-muted-80 max-w-md mx-auto">
        Soy el asistente de la Universidad Nacional de Colombia. Pregúntame sobre convocatorias de estudiantes auxiliares, monitores, becarios o información general de la UNAL.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {[
          '¿Qué convocatorias hay para Ingeniería?',
          '¿Cuánto pagan los auxiliares?',
          '¿Hay becas para posgrado?',
        ].map(q => (
          <span
            key={q}
            className="inline-block px-3 py-1.5 bg-canvas border border-hairline rounded-pill text-caption text-ink-muted-80"
          >
            {q}
          </span>
        ))}
      </div>
    </div>
  )
}
