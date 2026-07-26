# Requirements: Frontend — Chatbot RAG UNAL

## Contexto

Frontend del Chatbot RAG de la Universidad Nacional de Colombia, Sede Bogotá. React SPA con diseño **Glass Futurista** — glassmorphism, aurora animada WebGL, y temas dark/light.

Consta de dos secciones:
1. **Chat Público** (`/`) — interfaz conversacional abierta a cualquier estudiante
2. **Panel Administrativo** (`/admin`) — protegido con JWT, para gestión del sistema RAG

El backend está desplegado en AWS (API Gateway + Lambda). URL base: `https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod`

---

## Contratos del Backend (verificados 25 Jul 2026)

### POST /chat
- Request: `{ "question": "string" }`
- Response 200: `{ "answer": "string (markdown)", "sources": ["doc_id_1", ...] }`
- Response 400: `{ "error": "El campo 'question' es requerido" }`
- Response 500: `{ "error": "string" }`

### POST /admin/login
- Request: `{ "password": "string" }`
- Response 200: `{ "token": "jwt_string" }` (exp 8h, sub="admin", HS256)
- Response 401: `{ "error": "Contraseña incorrecta" }`

### GET /admin/status (requiere Bearer token)
- Response 200: `{ auxiliares_last_sync, auxiliares_total, auxiliares_last_id, monitores_last_sync, monitores_total, web_last_sync, web_total }`

### POST /admin/sync (requiere Bearer token)
- Request: `{ "source": "monitores" | "auxiliares" | "web" }`
- Response 200: `{ "status": "started", "source": "string" }`

### POST /admin/secrets (requiere Bearer token)
- Request: `{ "name": "param-name", "value": "nuevo-valor" }`
- Response 200: `{ "ok": true }`

---

## Requisitos Funcionales

### FR-1: Chat Público ✅
- FR-1.1: Campo de texto + envío con Enter o botón ✅
- FR-1.2: Indicador de typing animado (3 dots con colores gradient) ✅
- FR-1.3: Respuesta renderizada como markdown (prose-glass) ✅
- FR-1.4: Sources mostradas como chips pill debajo de la respuesta ✅
- FR-1.5: Historial en memoria (no persistido) ✅
- FR-1.6: Errores mostrados con mensaje amigable ✅
- FR-1.7: Input deshabilitado durante solicitud ✅
- FR-1.8: Auto-scroll al último mensaje ✅
- FR-1.9: Mensaje de bienvenida con sugerencias clickeables ✅
- FR-1.10: Botón "Limpiar" para resetear conversación ✅

### FR-2: Autenticación del Panel Admin ✅
- FR-2.1: Login con campo password ✅
- FR-2.2: Token JWT almacenado solo en memoria (useState) ✅
- FR-2.3: Auto-logout al expirar (verificación cada 60s) ✅
- FR-2.4: Logout manual con botón ✅
- FR-2.5: 401 en cualquier API call → auto-logout ✅

### FR-3: Panel Admin — Estado del Sistema ✅
- FR-3.1: Dashboard con 3 status cards (auxiliares, monitores, web) ✅
- FR-3.2: Fechas formateadas en español local ✅
- FR-3.3: Loading spinner y manejo de errores ✅
- FR-3.4: Botón refrescar ✅

### FR-4: Panel Admin — Sincronización Manual ✅
- FR-4.1: 3 botones de sync con feedback visual ✅
- FR-4.2: Toast de éxito/error ✅
- FR-4.3: Nota de advertencia sobre posible fallo del backend ✅

### FR-5: Panel Admin — Gestión de Secrets ✅
- FR-5.1: Formulario con name + value (type=password) ✅
- FR-5.2: Toast de confirmación/error ✅
- FR-5.3: Autocomplete off ✅

### FR-6: Navegación ✅
- FR-6.1: Rutas: `/` (chat) y `/admin` (panel) ✅
- FR-6.2: Sub-navegación admin: Estado, Sync, Secrets ✅
- FR-6.3: Guard de auth en admin (muestra LoginPage) ✅
- FR-6.4: Code-splitting con lazy loading para admin ✅

### FR-7: Temas Dark/Light ✅
- FR-7.1: Toggle de tema en header del chat ✅
- FR-7.2: Tema dark por defecto ✅
- FR-7.3: Variables CSS se actualizan dinámicamente via ThemeContext ✅
- FR-7.4: Transición suave al cambiar tema (0.4s) ✅
- FR-7.5: Background diferente por tema: Aurora WebGL (dark) vs MeshGradient CSS (light) ✅

---

## Requisitos No Funcionales

### NFR-1: Rendimiento ✅
- Bundle principal: ~140KB gzipped (incluye ogl para WebGL)
- Admin chunks: ~5KB gzipped (code-split)
- No hace polling

### NFR-2: Seguridad ✅
- JWT solo en memoria
- HTTPS obligatorio
- type="password" + autocomplete="off" en secrets

### NFR-3: Accesibilidad ✅
- aria-labels en inputs y botones
- Contraste verificado en ambos temas
- Navegación por teclado funcional

### NFR-4: Responsividad ✅
- Mobile-first con max-width constraints
- Chat usable desde 320px
- Admin desde 768px

### NFR-5: Testing ✅
- 37 tests unitarios (Vitest + Testing Library)
- Cobertura: API layer, hooks, AuthContext, utils
- `npm test` en <2s

### NFR-6: Stack Técnico ✅
- React 19 + TypeScript strict
- Tailwind CSS 4
- Vite 8
- React Router 8
- react-markdown + remark-gfm
- ogl (WebGL para Aurora)
- Vitest + Testing Library

---

## Restricciones

1. SPA pura (sin SSR/SSG)
2. Sin autenticación en chat público
3. Sin persistencia de conversación
4. Backend no se modifica
5. Presupuesto cero (todo free tier)
