# Design: Frontend — Chatbot RAG UNAL (Glass Futurista)

## Sistema de Diseño

Estilo **Glass Futurista**: glassmorphism con backdrop-filter, gradientes animados, aurora WebGL, y un sistema de temas dual (dark/light) con tokens CSS dinámicos.

### Paleta de Colores

#### Tema Dark (default)
| Token | Valor | Uso |
|---|---|---|
| `--color-bg` | `#06070d` | Fondo principal |
| `--color-text` | `#eef1fb` | Texto principal |
| `--color-text-muted` | `rgba(238,241,251,0.62)` | Texto secundario |
| `--color-text-faint` | `rgba(238,241,251,0.40)` | Texto terciario/placeholder |
| `--color-glass` | `rgba(255,255,255,0.06)` | Superficies glass |
| `--color-glass-strong` | `rgba(255,255,255,0.10)` | Glass más opaco (inputs, forms) |
| `--color-glass-border` | `rgba(255,255,255,0.14)` | Bordes de elementos glass |
| `--color-glass-highlight` | `rgba(255,255,255,0.22)` | Highlight superior (inset shadow) |
| `--color-field` | `rgba(255,255,255,0.05)` | Fondo de campos de input |
| `--color-accent-1` | `#2563ff` | Acento azul (aurora, gradientes) |
| `--color-accent-2` | `#7c3aed` | Acento púrpura |
| `--color-accent-3` | `#22d3ee` | Acento cyan (focus, highlights) |

#### Tema Light
| Token | Valor | Uso |
|---|---|---|
| `--color-bg` | `#e7eefb` | Fondo (azul pálido) |
| `--color-text` | `#0c1230` | Texto (azul oscuro) |
| `--color-text-muted` | `rgba(12,18,48,0.66)` | Texto secundario |
| `--color-text-faint` | `rgba(12,18,48,0.45)` | Texto terciario |
| `--color-glass` | `rgba(255,255,255,0.55)` | Glass (más opaco) |
| `--color-glass-strong` | `rgba(255,255,255,0.72)` | Glass forms |
| `--color-glass-border` | `rgba(255,255,255,0.85)` | Bordes (casi opacos) |
| `--color-glass-highlight` | `rgba(255,255,255,0.95)` | Highlight |
| `--color-field` | `rgba(255,255,255,0.6)` | Campos de input |
| `--color-accent-1` | `#4f8cff` | Azul más brillante |
| `--color-accent-2` | `#9b6bff` | Púrpura más suave |
| `--color-accent-3` | `#38dbef` | Cyan más luminoso |

### Tipografía
- **Display/UI:** Space Grotesk (Google Fonts) — weights 400, 500, 600, 700
- **Body:** system-ui, -apple-system, sans-serif
- **Base:** 16px

### Bordes y Radios
- Cards glass: `22px`
- Formularios: `24px`
- Botones pill: `9999px`
- Botones cuadrados: `15px`
- Logo/iconos: `14px–26px`

### Elevación
- **Glass cards:** `inset 0 1px 0 var(--color-glass-highlight), 0 16px 44px rgba(0,0,0,0.28)`
- **Botones gradient:** `0 10px 30px rgba(47,107,255,0.35)`
- **Glow pulse:** animación cíclica de box-shadow azul/cyan
- **Sin drop-shadows planos** — toda la profundidad viene del glass y blur

### Animaciones
| Nombre | Uso |
|---|---|
| `flow` | Gradiente animado en botones y logo (200% background-size) |
| `glowpulse` | Glow azul/cyan pulsante en botón de enviar y logo |
| `floaty` | Flotación suave en iconos del welcome |
| `dot` | Typing indicator (3 dots secuenciales) |
| `rise` | Entrada de elementos (fade-in + translateY) |
| `mesh1–4` | Movimiento de blobs del MeshGradient (light theme) |

---

## Backgrounds por Tema

### Dark: Aurora WebGL (`<Aurora />`)
- Componente basado en **ogl** (OpenGL ES 3.0 via WebGL2)
- Shader fragment con simplex noise para movimiento orgánico
- 3 color stops: `#2f6bff`, `#7c3aed`, `#22d3ee`
- Props: `blend=0.5`, `amplitude=1.0`, `speed=0.5`
- Canvas transparente con alpha blending

### Light: MeshGradient CSS (`<MeshGradient />`)
- 4 blobs animados con `radial-gradient` + CSS keyframes
- Colores pastel: `#a5b4fc`, `#c4b5fd`, `#67e8f9`, `#fda4af`
- `filter: blur(60px) saturate(140%)` en el contenedor
- Opacidad 0.7, sin impacto en GPU (pure CSS)

---

## Arquitectura

```
src/
├── main.tsx                    # Entry point React
├── App.tsx                     # Router + ThemeProvider
├── index.css                   # Tailwind + tokens + animations + glass utilities
├── api/                        # HTTP layer
│   ├── client.ts              # Fetch wrapper tipado con timeout
│   ├── chatApi.ts             # POST /chat
│   ├── adminApi.ts            # login, getStatus, triggerSync, updateSecret
│   ├── *.test.ts              # Tests
├── types/
│   ├── chat.ts                # ChatMessage, ChatResponse, ApiError
│   └── admin.ts               # SystemStatus, SyncSource, JwtPayload, etc.
├── context/
│   ├── AuthContext.tsx         # JWT en memoria + auto-expire + login/logout
│   ├── AuthContext.test.tsx
│   └── ThemeContext.tsx        # Dark/Light toggle con CSS custom properties
├── hooks/
│   ├── useChat.ts             # Estado de conversación
│   ├── useChat.test.ts
│   └── useToast.ts            # Sistema de notificaciones
├── utils/
│   ├── index.ts               # formatDate, decodeJwt, isTokenExpired, cn
│   └── index.test.ts
├── components/
│   ├── ui/
│   │   ├── Aurora.tsx         # WebGL aurora background (ogl)
│   │   └── MeshGradient.tsx   # CSS mesh gradient background
│   ├── shared/
│   │   └── Toast.tsx          # Notificaciones glass
│   ├── chat/
│   │   ├── MessageBubble.tsx  # Burbujas user/assistant con markdown
│   │   └── ChatInput.tsx      # Textarea + botón gradient
│   └── admin/
│       └── AdminLayout.tsx    # Layout con nav + aurora/mesh + outlet
└── pages/
    ├── ChatPage.tsx            # Chat completo con welcome + aurora/mesh
    └── admin/
        ├── LoginPage.tsx       # Login glass con aurora/mesh
        ├── DashboardPage.tsx   # Status cards glass
        ├── SyncPage.tsx        # Botones sync con toast
        └── SecretsPage.tsx     # Formulario secrets glass
```

---

## Componentes Clave

### ChatPage
- Layout `fixed inset-0` con 3 zonas: header (z-20), messages (z-10 scrollable), input (z-20)
- Background: Aurora (dark) o MeshGradient (light) en z-0
- Welcome message con icono flotante + sugerencias clickeables
- Theme toggle (luna/sol) en el header

### MessageBubble
- **Usuario:** gradiente animado (`flow 8s`), rounded `22px 22px 6px 22px`, sombra azul
- **Asistente:** glass card con border-gradient transparente, markdown rendering (`.prose-glass`), sources como chips
- **Typing:** 3 dots coloreados (cyan/púrpura/azul) con animación secuencial
- **Error:** glass card con texto en color error

### ChatInput
- Container `glass-strong` con `rounded-[26px]` y shadow
- Textarea transparente (sin borde ni bg)
- Botón de enviar: `rounded-[15px]`, gradient animado + glow pulse

### AdminLayout
- Header glass con badge de estado (dot verde + "Panel Admin")
- Navegación pill: activo = `btn-gradient`, inactivo = `glass`
- Contenido scrollable con Aurora/MeshGradient de fondo

### ThemeContext
- CSS custom properties aplicadas en `document.documentElement.style`
- Toggle instantáneo sin re-render pesado
- Transición en `html { transition: background 0.4s ease, color 0.4s ease }`

---

## Clases Utilitarias CSS

| Clase | Efecto |
|---|---|
| `.glass` | Background + border + backdrop-filter glass |
| `.glass-strong` | Glass más opaco (forms) |
| `.glass-card` | Glass completo con inset highlight + shadow |
| `.gradient-accent` | Gradiente animado 120deg (azul→púrpura→cyan) |
| `.gradient-glow` | Gradient + glow pulse animation |
| `.btn-gradient` | Botón pill con gradiente, sombra, hover/active |
| `.field-glass` | Input pill con fondo field, focus cyan |
| `.prose-glass` | Estilos markdown adaptados al tema glass |
| `.animate-rise` | Fade-in + translateY(14px→0) |
| `.animate-floaty` | Flotación suave (6s loop) |

---

## Dependencias

### Producción
| Paquete | Versión | Propósito |
|---|---|---|
| react | ^19.2 | UI framework |
| react-dom | ^19.2 | DOM renderer |
| react-router | ^8.3 | Routing SPA |
| react-markdown | ^10.1 | Renderizado markdown |
| remark-gfm | ^4.0 | GitHub Flavored Markdown |
| ogl | ^1.0 | WebGL para Aurora shader |

### Desarrollo
| Paquete | Versión | Propósito |
|---|---|---|
| vite | ^8.1 | Bundler |
| @vitejs/plugin-react | ^6.0 | React fast-refresh |
| tailwindcss | ^4.3 | Estilos utility-first |
| @tailwindcss/vite | ^4.3 | Plugin Tailwind para Vite |
| typescript | ~6.0 | Type-checking |
| vitest | ^4.1 | Test runner |
| @testing-library/react | ^16.3 | Component testing |
| @testing-library/jest-dom | ^7.0 | DOM matchers |
| jsdom | ^29.1 | DOM environment para tests |
| oxlint | ^1.71 | Linter ultra-rápido |

---

## Configuración

### `.env`
```
VITE_API_BASE_URL=https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod
```

### Build
```bash
npm run build    # tsc -b && vite build → dist/
npm run dev      # Vite dev server con HMR
npm test         # Vitest (37 tests)
npm run lint     # oxlint
```

### Output de Producción
- `dist/index.html` — Entry HTML
- `dist/assets/index-*.js` — Main bundle (~140KB gz)
- `dist/assets/index-*.css` — Estilos (~6KB gz)
- `dist/assets/AdminLayout-*.js` — Admin chunk (~2KB gz)
- `dist/assets/DashboardPage-*.js` — Dashboard chunk (~1.2KB gz)
- `dist/assets/SyncPage-*.js` — Sync chunk (~1.2KB gz)
- `dist/assets/SecretsPage-*.js` — Secrets chunk (~0.9KB gz)
