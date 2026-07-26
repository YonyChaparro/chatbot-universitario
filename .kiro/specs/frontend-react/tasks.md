# Tasks: Frontend — Chatbot RAG UNAL (Glass Futurista)

Estado: **✅ Todas las tareas completadas**

---

## Fase 1: Scaffolding ✅

| Task | Estado | Entregable |
|---|---|---|
| 1.1 Proyecto Vite + React + TS | ✅ | `npm run dev` funcional |
| 1.2 Tailwind CSS 4 | ✅ | `@tailwindcss/vite` plugin |
| 1.3 React Router 8 | ✅ | Rutas `/` y `/admin` con lazy loading |
| 1.4 Variable de entorno API | ✅ | `.env` con `VITE_API_BASE_URL` |
| 1.5 Vitest + Testing Library | ✅ | 37 tests pasando |
| 1.6 Linter (oxlint) | ✅ | 0 errores/warnings |

---

## Fase 2: API Layer ✅

| Task | Estado | Archivo |
|---|---|---|
| 2.1 HTTP client wrapper | ✅ | `src/api/client.ts` (timeout, error handling, Bearer) |
| 2.2 Chat API | ✅ | `src/api/chatApi.ts` |
| 2.3 Admin API | ✅ | `src/api/adminApi.ts` (login, status, sync, secrets) |
| 2.4 Tipos TypeScript | ✅ | `src/types/chat.ts`, `src/types/admin.ts` |

---

## Fase 3: Hooks y Lógica ✅

| Task | Estado | Archivo |
|---|---|---|
| 3.1 useChat | ✅ | `src/hooks/useChat.ts` |
| 3.2 AuthContext + useAuth | ✅ | `src/context/AuthContext.tsx` |
| 3.3 ThemeContext + useTheme | ✅ | `src/context/ThemeContext.tsx` |
| 3.4 useToast | ✅ | `src/hooks/useToast.ts` |
| 3.5 Utilities | ✅ | `src/utils/index.ts` (formatDate, decodeJwt, cn) |

---

## Fase 4: UI — Chat ✅

| Task | Estado | Archivo |
|---|---|---|
| 4.1 ChatPage (layout + welcome) | ✅ | `src/pages/ChatPage.tsx` |
| 4.2 MessageBubble (gradient user + glass assistant + markdown) | ✅ | `src/components/chat/MessageBubble.tsx` |
| 4.3 ChatInput (glass container + gradient button) | ✅ | `src/components/chat/ChatInput.tsx` |
| 4.4 Typing indicator (3 colored dots) | ✅ | Dentro de MessageBubble |
| 4.5 Source chips | ✅ | Dentro de MessageBubble |

---

## Fase 5: UI — Admin ✅

| Task | Estado | Archivo |
|---|---|---|
| 5.1 LoginPage (glass form + aurora/mesh) | ✅ | `src/pages/admin/LoginPage.tsx` |
| 5.2 AdminLayout (glass nav + badge) | ✅ | `src/components/admin/AdminLayout.tsx` |
| 5.3 DashboardPage (status cards) | ✅ | `src/pages/admin/DashboardPage.tsx` |
| 5.4 SyncPage (sync buttons + toast) | ✅ | `src/pages/admin/SyncPage.tsx` |
| 5.5 SecretsPage (glass form) | ✅ | `src/pages/admin/SecretsPage.tsx` |
| 5.6 Toast notifications | ✅ | `src/components/shared/Toast.tsx` |

---

## Fase 6: Backgrounds ✅

| Task | Estado | Archivo |
|---|---|---|
| 6.1 Aurora WebGL (dark theme) | ✅ | `src/components/ui/Aurora.tsx` (ogl shader) |
| 6.2 MeshGradient CSS (light theme) | ✅ | `src/components/ui/MeshGradient.tsx` |
| 6.3 Condicional por tema | ✅ | En ChatPage, AdminLayout, LoginPage |

---

## Fase 7: Integración ✅

| Task | Estado | Detalle |
|---|---|---|
| 7.1 Code-splitting admin | ✅ | `React.lazy()` + `Suspense` |
| 7.2 Theme toggle | ✅ | Icono luna/sol en header |
| 7.3 CSS transitions | ✅ | `background 0.4s ease` |
| 7.4 Build de producción | ✅ | ~140KB main + ~5KB admin gz |
| 7.5 Tests completos | ✅ | 37/37 pasando |

---

## Fase 8: Testing ✅

| Suite | Tests | Cobertura |
|---|---|---|
| `api/client.test.ts` | 7 | Success, headers, 4xx, 5xx, timeout, network |
| `api/chatApi.test.ts` | 2 | Send question, handle error |
| `api/adminApi.test.ts` | 6 | login, getStatus, triggerSync, updateSecret |
| `hooks/useChat.test.ts` | 5 | States, send/receive, error, clear, loading |
| `context/AuthContext.test.tsx` | 4 | Login, logout, expired, initial |
| `utils/index.test.ts` | 13 | formatDate, decodeJwt, isTokenExpired, cn |
| **Total** | **37** | API + hooks + context + utils |

---

## Métricas del Build

| Métrica | Valor |
|---|---|
| Bundle principal (gz) | ~140 KB |
| CSS (gz) | ~6 KB |
| Admin chunks (gz) | ~5 KB total |
| Tiempo de build | <250ms |
| Tiempo de tests | <2s |
| Lint warnings | 0 |
| TypeScript errors | 0 |
