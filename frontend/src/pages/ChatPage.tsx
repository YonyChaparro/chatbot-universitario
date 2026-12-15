import { useRef, useEffect, useCallback, lazy, Suspense } from 'react'
import { useNavigate } from 'react-router'
import { useChat } from '../hooks/useChat'
import { useTheme } from '../context/ThemeContext'
import { MessageBubble } from '../components/chat/MessageBubble'
import { ChatInput } from '../components/chat/ChatInput'
import type { CardNavItem } from '../components/ui/CardNav'
import { Auri } from '../components/ui/Auri'
import Aurora from '../components/ui/Aurora'
import MeshGradient from '../components/ui/MeshGradient'

const CardNav = lazy(() => import('../components/ui/CardNav'))

export function ChatPage() {
  const { messages, isLoading, sendMessage, retryMessage, clearHistory } = useChat()
  const { isDark, toggleTheme } = useTheme()
  const messageRefs = useRef(new Map<string, HTMLDivElement>())
  const navigate = useNavigate()

  // Keep the view on the question while a reply is pending, and on the start of
  // the reply once it arrives. Long answers must not open at their end.
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (!last) return
    const anchor = last.role === 'assistant' && last.status === 'sending' ? messages[messages.length - 2] : last
    if (!anchor) return
    messageRefs.current.get(anchor.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [messages])

  const handleSuggestion = useCallback((text: string) => {
    sendMessage(text)
  }, [sendMessage])

  const navItems: CardNavItem[] = [
    {
      label: 'Chat',
      bgColor: isDark ? 'rgba(47,107,255,0.15)' : 'rgba(47,107,255,0.08)',
      textColor: isDark ? '#eef1fb' : '#0c1230',
      links: [
        { label: 'Nueva conversación', ariaLabel: 'Limpiar chat', onClick: clearHistory },
      ],
    },
    {
      label: 'Información',
      bgColor: isDark ? 'rgba(124,58,237,0.15)' : 'rgba(124,58,237,0.08)',
      textColor: isDark ? '#eef1fb' : '#0c1230',
      links: [
        { label: 'Convocatorias auxiliares', ariaLabel: 'Info auxiliares', onClick: () => sendMessage('¿Qué convocatorias de auxiliares hay abiertas?') },
        { label: 'Monitores y becarios', ariaLabel: 'Info monitores', onClick: () => sendMessage('¿Qué convocatorias de monitores hay?') },
      ],
    },
    {
      label: 'Admin',
      bgColor: isDark ? 'rgba(34,211,238,0.12)' : 'rgba(34,211,238,0.08)',
      textColor: isDark ? '#eef1fb' : '#0c1230',
      links: [
        { label: 'Panel administrativo', ariaLabel: 'Ir al panel admin', onClick: () => navigate('/admin') },
      ],
    },
  ]

  const themeToggle = (
    <button
      onClick={toggleTheme}
      title="Cambiar tema"
      className="w-9 h-9 rounded-[10px] flex items-center justify-center cursor-pointer transition-all hover:-translate-y-0.5"
      style={{
        background: 'var(--color-glass-strong)',
        border: '1px solid var(--color-glass-border)',
        color: 'var(--color-text)',
      }}
    >
      {isDark ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      )}
    </button>
  )

  return (
    <div
      className="fixed inset-0 flex flex-col"
      style={{ background: 'var(--color-bg)', transition: 'background 0.4s ease' }}
    >
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {isDark ? (
          <Aurora colorStops={['#2f6bff', '#7c3aed', '#22d3ee']} blend={0.5} amplitude={1.0} speed={0.5} />
        ) : (
          <MeshGradient colors={['#a5b4fc', '#c4b5fd', '#67e8f9', '#fda4af']} speed={0.8} />
        )}
      </div>

      {/* Header scrim: blurs messages that scroll under the floating nav. The blur and a
          light tint both fade out toward the bottom, so the Aurora/MeshGradient background
          stays visible behind the header with no flat band. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[104px] pointer-events-none z-[15]"
        style={{
          background: 'linear-gradient(to bottom, color-mix(in srgb, var(--color-bg) 30%, transparent), transparent)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          maskImage: 'linear-gradient(to bottom, black 35%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent)',
        }}
      />

      {/* CardNav */}
      <Suspense fallback={null}>
        <CardNav
          items={navItems}
          baseColor="var(--color-nav-bg)"
          menuColor={isDark ? '#eef1fb' : '#0c1230'}
          rightSlot={themeToggle}
          ease="circ.out"
        />
      </Suspense>

      {/* Messages area - offset for the floating nav */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 pt-24 pb-8">
        <div className="max-w-[960px] mx-auto flex flex-col gap-4">
          {messages.length === 0 && <WelcomeMessage onSuggestion={handleSuggestion} />}
          {messages.map(msg => (
            // scroll-mt clears the floating header (about 80px) when a message is scrolled into view.
            <div
              key={msg.id}
              ref={el => {
                if (el) messageRefs.current.set(msg.id, el)
                else messageRefs.current.delete(msg.id)
              }}
              className="scroll-mt-28"
            >
              <MessageBubble
                message={msg}
                onRetry={msg.status === 'error' ? () => retryMessage(msg.id) : undefined}
                retryDisabled={isLoading}
              />
            </div>
          ))}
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
      <div className="flex justify-center mb-4">
        <Auri pose="happy" size={160} />
      </div>

      <h2 className="text-[34px] font-semibold text-[var(--color-text)] mb-3 tracking-[-0.5px]" style={{ fontFamily: 'var(--font-display)' }}>¡Hola! Soy Auri</h2>
      <p className="text-[17px] text-[var(--color-text-muted)] max-w-[520px] mx-auto leading-relaxed" style={{ textWrap: 'pretty' as any }}>
        Tu asistente de la Universidad Nacional de Colombia. Pregúntame sobre convocatorias de estudiantes auxiliares, monitores, becarios o información general de la UNAL.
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
