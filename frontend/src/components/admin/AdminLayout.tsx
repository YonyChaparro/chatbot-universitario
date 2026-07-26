import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { LoginPage } from '../../pages/admin/LoginPage'
import Aurora from '../ui/Aurora'
import MeshGradient from '../ui/MeshGradient'

const navItems = [
  { to: '/admin', label: 'Estado', end: true },
  { to: '/admin/sync', label: 'Sync', end: false },
  { to: '/admin/secrets', label: 'Secrets', end: false },
]

export function AdminLayout() {
  const { isAuthenticated, logout } = useAuth()
  const { isDark } = useTheme()

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: 'var(--color-bg)', transition: 'background 0.4s ease' }}>
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {isDark ? (
          <Aurora colorStops={['#2f6bff', '#7c3aed', '#22d3ee']} blend={0.4} amplitude={0.8} speed={0.3} />
        ) : (
          <MeshGradient colors={['#a5b4fc', '#c4b5fd', '#67e8f9', '#bae6fd']} speed={0.6} />
        )}
      </div>

      {/* Admin header */}
      <header
        className="relative z-20 flex-shrink-0 px-6 py-4 flex items-center justify-between gap-4"
        style={{
          background: 'var(--color-glass)',
          borderBottom: '1px solid var(--color-glass-border)',
          backdropFilter: 'blur(22px) saturate(150%)',
          WebkitBackdropFilter: 'blur(22px) saturate(150%)',
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-[var(--color-text-muted)]"
            style={{ fontFamily: 'var(--font-display)', background: 'var(--color-glass)', border: '1px solid var(--color-glass-border)' }}
          >
            <span className="w-2 h-2 rounded-full bg-[#34d399]" style={{ boxShadow: '0 0 10px #34d399' }} />
            Panel Admin — Chatbot UNAL
          </span>
        </div>
        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-2">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? 'px-4 py-2 rounded-full btn-gradient text-[13.5px] font-semibold'
                    : 'px-4 py-2 rounded-full text-[13.5px] font-semibold text-[var(--color-text-muted)] transition-all hover:text-white hover:-translate-y-0.5'
                }
                style={({ isActive }) => isActive ? { fontFamily: 'var(--font-display)' } : {
                  fontFamily: 'var(--font-display)',
                  background: 'var(--color-glass)',
                  border: '1px solid var(--color-glass-border)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                }}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={logout}
            className="text-sm text-[var(--color-text-muted)] font-medium cursor-pointer hover:text-[var(--color-text)] transition-colors ml-2"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-6 py-8">
        <div className="max-w-[960px] mx-auto animate-rise">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
