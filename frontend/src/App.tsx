import { BrowserRouter, Routes, Route, Navigate } from 'react-router'
import { lazy, Suspense } from 'react'
import { ChatPage } from './pages/ChatPage'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'

// Lazy-loaded admin pages (code-split)
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(m => ({ default: m.AdminLayout })))
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage').then(m => ({ default: m.DashboardPage })))
const SyncPage = lazy(() => import('./pages/admin/SyncPage').then(m => ({ default: m.SyncPage })))
const SecretsPage = lazy(() => import('./pages/admin/SecretsPage').then(m => ({ default: m.SecretsPage })))

function AdminFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
      <div className="w-8 h-8 rounded-full border-2 border-[var(--color-accent-3)] border-t-transparent animate-spin" />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<ChatPage />} />
          <Route
            path="/admin"
            element={
              <AuthProvider>
                <Suspense fallback={<AdminFallback />}>
                  <AdminLayout />
                </Suspense>
              </AuthProvider>
            }
          >
            <Route index element={<Suspense fallback={<AdminFallback />}><DashboardPage /></Suspense>} />
            <Route path="sync" element={<Suspense fallback={<AdminFallback />}><SyncPage /></Suspense>} />
            <Route path="secrets" element={<Suspense fallback={<AdminFallback />}><SecretsPage /></Suspense>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
