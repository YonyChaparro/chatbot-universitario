# Auri — Guía de Mascota

Documentación oficial de la mascota del **Asistente UNAL**, el chatbot RAG de la Universidad Nacional de Colombia (Sede Bogotá).

> **Recursos generados:** los PNG de cada pose (fondo transparente, 2×) están en la carpeta [`recursos-auri/`](./recursos-auri).
> **Componente vivo:** `Auri.dc.html` (mascota) y `Mascota Auri.dc.html` (hoja de personaje).

---

## 1. Identidad

**Auri** es un pequeño robot graduado de la UNAL: cercano, cálido y siempre listo para ayudar al estudiante a encontrar convocatorias de estudiantes auxiliares, monitorías, becas e información general de la universidad.

Encarna la promesa del producto — *responder en segundos lo que hoy exige navegar entre hojas de cálculo, PDFs y páginas web* — con un rostro amable que le baja la formalidad al trámite.

### El nombre

**Auri** nace de dos ideas:
- **Aurora** — el fondo *glass* con aurora WebGL que define la interfaz.
- **Aurum** (oro) — cálido, luminoso, valioso; refleja el tono acogedor.

Alternativas descartadas pero disponibles: **Coni** (cóndor), **Nael**, **Uma**, **Vale**.

---

## 2. Personalidad

| Rasgo | Cómo se expresa |
| --- | --- |
| **Cercana y cálida** | Lenguaje en primera persona, saludos breves, rubor en la pose feliz. |
| **Curiosa y servicial** | Ofrece siguientes pasos ("¿te muestro los requisitos?"). |
| **Confiable** | Cita siempre las fuentes; nunca inventa datos de convocatorias. |

**Tono de voz:** claro, breve, colombiano neutro y respetuoso. Trata al estudiante de "tú". Evita la jerga técnica (RAG, embeddings, Lambda) frente al usuario final.

---

## 3. El guiño a la UNAL

Auri lleva un **birrete de grado con borla dorada**. Es el único elemento institucional y se mantiene **discreto** a propósito: conecta con la vida universitaria sin recargar ni competir con la marca de la UNAL. En reposo, la borla se balancea suavemente.

---

## 4. Estilo visual

Auri hereda el sistema **Glass Futurista** del proyecto (ver `frontend/DESIGN.md`).

### Paleta

| Uso | Color |
| --- | --- |
| Acento primario (degradado) | `#2f6bff → #7c3aed → #22d3ee` |
| Ojos / luz (cyan) | `#38dbef` |
| Pantalla del rostro | `#141a3d → #05060f` |
| Birrete / borla | `#ffd77a` (oro) |
| Rubor (feliz) | `#ff7ac8` |
| Estado de error (ámbar) | `#f5b23d` |
| Vidrio (glass) | `rgba(255,255,255,0.06)` + `backdrop-filter: blur(22px)` |

### Construcción

- **Cuerpo:** rectángulo redondeado (radio ~46) con relleno *glass* translúcido y borde con degradado de acento.
- **Rostro:** pantalla oscura empotrada con brillo interior superior.
- **Ojos:** círculos con degradado radial cyan→azul y punto de luz.
- **Orejas y manos:** cápsulas y círculos flotantes con el degradado de acento.
- **Profundidad:** siempre mediante *blur* + brillo interior (inset highlight), nunca sombras planas.

### Tipografía de apoyo

- **Display:** Space Grotesk (600/700).
- **Cuerpo:** system-ui.

---

## 5. Estados de ánimo

Cinco poses cubren todo el ciclo de la conversación. Cada una tiene micro-animaciones vivas (flotar, parpadear, pulso).

| Pose | `pose=` | Cuándo usarla | Recurso |
| --- | --- | --- | --- |
| **En reposo** | `idle` | Estado por defecto; espera la pregunta. Flota y parpadea. | ![idle](./recursos-auri/auri-idle.png) |
| **Pensando** | `thinking` | Mientras se consultan las fuentes RAG. Inclina la cabeza y muestra puntos. | ![thinking](./recursos-auri/auri-thinking.png) |
| **Feliz** | `happy` | Respuesta útil encontrada; confirmaciones positivas. Ojos ^^ y rubor. | ![happy](./recursos-auri/auri-happy.png) |
| **Ups / Error** | `error` | Fallo o sin resultados. Ojos en X, tono ámbar, se disculpa con amabilidad. | ![error](./recursos-auri/auri-error.png) |
| **Celebrando** | `celebrating` | Acción completada con éxito (sync, envío). Confeti y brazos arriba. | ![celebrating](./recursos-auri/auri-celebrating.png) |

---

## 6. Uso en el producto

- **Avatar en el chat** — junto a cada respuesta del asistente (contenedor ~46 px, `idle`; pasa a `thinking` mientras responde).
- **Pantalla de bienvenida** — hero grande con `happy` y el saludo "¡Hola! Soy Auri".
- **Estado de "pensando"** — `thinking` acompañando el indicador de puntos mientras corre la consulta (~1–2 s).
- **Estados vacíos y de error** — `error` cuando no hay resultados o falla el backend.
- **Panel admin** — `celebrating` al completar una sincronización manual.

### Escala

Funciona desde ~46 px (avatar) hasta hero de 300+ px. El SVG es vectorial: escala sin pérdida. En tamaños pequeños, el birrete y las manos siguen legibles.

---

## 7. Buenas prácticas

**Sí**
- Usar el degradado de acento oficial en cuerpo, orejas y manos.
- Mantener la pose acorde al momento de la conversación.
- Conservar el aire alrededor (el halo/glow) sobre fondos oscuros.

**No**
- No recolorear a tonos fuera de la paleta Glass Futurista.
- No agrandar el birrete ni añadir más elementos institucionales.
- No usar sombras planas (*drop-shadow*) duras: la profundidad es por *blur*.
- No estirar el SVG con proporciones no uniformes.

---

## 8. Especificaciones técnicas

- **Componente reutilizable:** `Auri.dc.html`
- **Prop:** `pose` — `"idle" | "thinking" | "happy" | "error" | "celebrating"` (default `"idle"`).
- **Formato:** SVG inline vectorial + animaciones CSS (`@keyframes`). Fondo transparente.
- **Hoja de personaje:** `Mascota Auri.dc.html` (hero, poses, contexto y variantes).
- **Exportados:** `recursos-auri/auri-{pose}.png` (680×760, transparente, 2×).

### Uso como componente

```html
<dc-import name="Auri" pose="thinking" hint-size="100%,100%"
  style="width:100%;height:100%"></dc-import>
```
