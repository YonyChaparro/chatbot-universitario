import { useRef, useEffect, useCallback } from 'react'
import { useChat } from '../hooks/useChat'
import { useTheme } from '../context/ThemeContext'
import { MessageBubble } from '../components/chat/MessageBubble'
import { ChatInput } from '../components/chat/ChatInput'
import Aurora from '../components/ui/Aurora'
import MeshGradient from '../components/ui/MeshGradient'

export function ChatPage() {
  const { messages, isLoading, sendMessage, clearHistory } = useChat()
  const { isDark, toggleTheme } = useTheme()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSuggestion = useCallback((text: string) => {
    sendMessage(text)
  }, [sendMessage])

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{ background: 'var(--color-bg)', transition: 'background 0.4s ease' }}
    >
      {/* Background - Aurora (dark) or MeshGradient (light) */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {isDark ? (
          <Aurora
            colorStops={['#2f6bff', '#7c3aed', '#22d3ee']}
            blend={0.5}
            amplitude={1.0}
            speed={0.5}
          />
        ) : (
          <MeshGradient
            colors={['#a5b4fc', '#c4b5fd', '#67e8f9', '#fda4af']}
            speed={0.8}
          />
        )}
      </div>

      {/* Header */}
      <header
        className="relative z-20 flex-shrink-0 flex items-center justify-between gap-4 px-6 py-4"
        style={{
          background: 'var(--color-glass)',
          borderBottom: '1px solid var(--color-glass-border)',
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
        }}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[14px] gradient-accent gradient-glow flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-[15px] tracking-wide" style={{ fontFamily: 'var(--font-display)' }}>UN</span>
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[19px] text-[var(--color-text)] leading-tight tracking-[-0.2px]" style={{ fontFamily: 'var(--font-display)' }}>Asistente UNAL</div>
            <div className="font-medium text-xs text-[var(--color-text-faint)] tracking-wide truncate" style={{ fontFamily: 'var(--font-display)' }}>Universidad Nacional de Colombia</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              onClick={clearHistory}
              className="px-4 py-2 rounded-full text-sm text-[var(--color-text-muted)] font-semibold cursor-pointer transition-all hover:text-[var(--color-text)] hover:-translate-y-0.5"
              style={{
                fontFamily: 'var(--font-display)',
                background: 'var(--color-glass)',
                border: '1px solid var(--color-glass-border)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
              }}
            >
              Limpiar
            </button>
          )}
          <button
            onClick={toggleTheme}
            title="Cambiar tema"
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:-translate-y-0.5 hover:brightness-110"
            style={{
              background: 'var(--color-glass-strong)',
              border: '1px solid var(--color-glass-border)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color: 'var(--color-text)',
            }}
          >
            {isDark ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            )}
          </button>
        </div>
      </header>

      {/* Messages area */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 py-8">
        <div className="max-w-[820px] mx-auto flex flex-col gap-4">
          {messages.length === 0 && <WelcomeMessage onSuggestion={handleSuggestion} />}
          {messages.map(msg => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Input area */}
      <div className="relative z-20 flex-shrink-0 px-5 pb-6 pt-4">
        <ChatInput onSend={sendMessage} disabled={isLoading} />
      </div>
    </div>
  )
}

function WelcomeMessage({ onSuggestion }: { onSuggestion: (text: string) => void }) {
  const suggestions = [
    '¿Qué convocatorias hay para Ingeniería?',
    '¿Cuánto pagan los auxiliares?',
    '¿Hay becas para posgrado?',
  ]

  return (
    <div className="text-center py-12 animate-rise">
      <div className="w-[92px] h-[92px] mx-auto mb-6 rounded-[26px] glass-card flex items-center justify-center animate-floaty">
        <div className="w-[52px] h-[52px] rounded-2xl gradient-accent flex items-center justify-center">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 4.8L18.7 9.7 13.9 11.6 12 16.4 10.1 11.6 5.3 9.7 10.1 7.8z" />
            <path d="M19 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
          </svg>
        </div>
      </div>

      <h2 className="text-[34px] font-semibold text-[var(--color-text)] mb-3 tracking-[-0.5px]" style={{ fontFamily: 'var(--font-display)' }}>¡Hola!</h2>
      <p className="text-[17px] text-[var(--color-text-muted)] max-w-[520px] mx-auto leading-relaxed" style={{ textWrap: 'pretty' as any }}>
        Soy el asistente de la Universidad Nacional de Colombia. Pregúntame sobre convocatorias de estudiantes auxiliares, monitores, becarios o información general de la UNAL.
      </p>

      <div className="mt-7 flex flex-wrap justify-center gap-2.5">
        {suggestions.map(s => (
          <button
            key={s}
            onClick={() => onSuggestion(s)}
            className="px-[18px] py-[11px] rounded-full text-sm text-[var(--color-text-muted)] font-medium cursor-pointer transition-all hover:text-white hover:-translate-y-0.5"
            style={{
              background: 'var(--color-glass)',
              border: '1px solid var(--color-glass-border)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            }}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
