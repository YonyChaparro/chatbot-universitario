# DESIGN.md — Glass Futurista (Chatbot UNAL)

## Sistema de Diseño

Glassmorphism con aurora WebGL (dark) y mesh gradient CSS (light).

### Colores (Dark Theme)
- Background: `#06070d`
- Text: `#eef1fb`
- Glass: `rgba(255,255,255,0.06)` con `backdrop-filter: blur(22px) saturate(150%)`
- Accent gradient: `linear-gradient(120deg, #2f6bff, #7c3aed, #22d3ee)`
- Focus: `#22d3ee` con glow `0 0 0 3px rgba(34,211,238,0.18)`

### Colores (Light Theme)
- Background: `#e7eefb`
- Text: `#0c1230`
- Glass: `rgba(255,255,255,0.55)` (más opaco)
- Accents más brillantes: `#4f8cff`, `#9b6bff`, `#38dbef`

### Tipografía
- Display: Space Grotesk (600/700 para headlines)
- Body: system-ui, -apple-system
- Base: 16px

### Backgrounds
- **Dark:** `<Aurora />` — WebGL shader con ogl, simplex noise, 3 color stops
- **Light:** `<MeshGradient />` — 4 blobs CSS animados con blur(60px)

### Principios
- UI recede: glassmorphism invisible hasta hover/focus
- Single gradient accent: azul→púrpura→cyan en todos los CTAs
- Profundidad via blur + inset highlight, nunca drop-shadows planos
- Transiciones: `0.4s ease` para temas, `0.15s` para interacciones
- Buttons: `hover:-translate-y-2px`, `active:scale(0.97)`
