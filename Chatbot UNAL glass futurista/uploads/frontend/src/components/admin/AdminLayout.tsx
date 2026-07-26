import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../../context/AuthContext'
import { LoginPage } from '../../pages/admin/LoginPage'
import { cn } from '../../utils'

const navItems = [
  { to: '/admin', label: 'Estado', end: true },
  { to: '/admin/sync', label: 'Sincronización', end: false },
  { to: '/admin/secrets', label: 'Secrets', end: false },
]

export function AdminLayout() {
  const { isAuthenticated, logout } = useAuth()

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <div className="min-h-dvh bg-canvas-parchment">
      {/* Header */}
      <header className="bg-surface-tile-1 text-on-dark px-6 py-4 flex items-center justify-between">
        <h1 className="text-tagline">Panel Admin — Chatbot UNAL</h1>
        <button
          onClick={logout}
          className="text-caption text-body-muted hover:text-on-dark active-scale cursor-pointer"
        >
          Cerrar sesión
        </button>
      </header>

      {/* Navigation */}
      <nav className="bg-canvas border-b border-hairline px-6 py-3 flex gap-4">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'px-4 py-2 rounded-pill text-caption transition-colors',
                isActive
                  ? 'bg-primary text-on-primary'
                  : 'text-ink-muted-80 hover:bg-canvas-parchment'
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
