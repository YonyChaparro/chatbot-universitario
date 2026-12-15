import { useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { Program, Mesh, Triangle, Color } from 'ogl'
import { createOglRenderer } from '../../utils/ogl'
import SpecularButton from '../ui/SpecularButton'
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition'

interface ChatInputProps {
  onSend: (text: string) => void
  disabled: boolean
}

// Reuse the same shader from SpecularButton for the input container border
const PAD = 20
const VERT = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform vec2 uHalfSize;
uniform float uRadius;
uniform float uAngle;
uniform float uPx;
uniform vec3 uLineColor;
uniform vec3 uBaseColor;
uniform float uIntensity;
uniform float uShineSize;
uniform float uShineFade;
uniform float uThickness;
uniform float uBaseWidth;
out vec4 fragColor;

float sdRoundedRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float gaussianLine(float d, float sigma) {
  float x = d / (sigma + 1e-6);
  float k = mix(1.0, 1.6, smoothstep(0.0, 1.5, x));
  return exp(-k * x * x);
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float d = sdRoundedRect(p, uHalfSize, uRadius);
  vec2 L = vec2(cos(uAngle), sin(uAngle));
  float base = (1.0 - smoothstep(0.0, uBaseWidth, abs(d))) * 0.35;
  vec2 nEll = normalize(p / (uHalfSize * uHalfSize) + 1e-6);
  float phi = acos(clamp(abs(dot(nEll, L)), 0.0, 1.0));
  float rim = 1.0 - smoothstep(uShineSize - uShineFade, uShineSize + uShineFade + 1e-4, phi);
  float line = gaussianLine(d, uThickness);
  float edgeClamp = 1.0 - smoothstep(0.5 * uPx, 3.0 * uPx, abs(d));
  float hi = line * rim * edgeClamp * uIntensity;
  vec3 col = uBaseColor * base + uLineColor * hi;
  float a = clamp(base + hi, 0.0, 1.0);
  fragColor = vec4(col, a);
}
`

function useSpecularBorder(containerRef: React.RefObject<HTMLDivElement | null>) {
  const fxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    const fx = fxRef.current
    if (!container || !fx) return

    const dpr = window.devicePixelRatio || 1
    const renderer = createOglRenderer({ alpha: true, premultipliedAlpha: true, antialias: true, dpr })
    // No WebGL: the input keeps working without its glow effect.
    if (!renderer) return
    const gl = renderer.gl
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const geometry = new Triangle(gl)
    if (geometry.attributes.uv) delete geometry.attributes.uv

    const program = new Program(gl, {
      vertex: VERT,
      fragment: FRAG,
      uniforms: {
        uCenter: { value: [0, 0] },
        uHalfSize: { value: [1, 1] },
        uRadius: { value: 0 },
        uAngle: { value: 2.4 },
        uPx: { value: dpr },
        uLineColor: { value: [1, 1, 1] },
        uBaseColor: { value: [0.32, 0.32, 0.32] },
        uIntensity: { value: 1 },
        uShineSize: { value: 0.17 },
        uShineFade: { value: 0.7 },
        uThickness: { value: 1 },
        uBaseWidth: { value: dpr },
      },
    })

    const mesh = new Mesh(gl, { geometry, program })
    fx.appendChild(gl.canvas)

    const sizeRef = { w: 1, h: 1 }
    const resize = () => {
      const rect = container.getBoundingClientRect()
      sizeRef.w = rect.width
      sizeRef.h = rect.height
      renderer.setSize(rect.width + PAD * 2, rect.height + PAD * 2)
      program.uniforms.uCenter.value = [(PAD + rect.width / 2) * dpr, (PAD + rect.height / 2) * dpr]
      program.uniforms.uHalfSize.value = [(rect.width / 2) * dpr, (rect.height / 2) * dpr]
    }
    const ro = new ResizeObserver(resize)
    ro.observe(container)
    resize()

    let pointerAngle: number | null = null
    let proximityT = 0
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = Math.max(rect.left - e.clientX, 0, e.clientX - rect.right)
      const dy = Math.max(rect.top - e.clientY, 0, e.clientY - rect.bottom)
      const dist = Math.hypot(dx, dy)
      if (dist === 0) {
        const nx = (e.clientX - cx) / (rect.width / 2)
        const ny = (cy - e.clientY) / (rect.height / 2)
        pointerAngle = Math.atan2(2 / rect.height, -2 / rect.width) + nx * 0.3 + ny * 0.15
      } else {
        pointerAngle = Math.atan2(cy - e.clientY, e.clientX - cx)
      }
      const t = Math.max(0, 1 - dist / 300)
      proximityT = t * t * (3 - 2 * t)
    }
    window.addEventListener('pointermove', onPointerMove)

    let angle = 2.4
    let idleAngle = 2.4
    let bright = 0
    let last = performance.now()
    let raf = 0
    const lineC = new Color()
    const baseC = new Color()

    const update = (now: number) => {
      raf = requestAnimationFrame(update)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now

      idleAngle += 0.3 * dt
      const steer = pointerAngle != null
      const target = steer ? pointerAngle : idleAngle
      const diff = ((target! - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      angle += diff * (1 - Math.exp(-dt * 7))

      bright += (proximityT - bright) * (1 - Math.exp(-dt * 8))

      lineC.set('#22d3ee')
      baseC.set('#7c3aed')
      program.uniforms.uAngle.value = angle
      program.uniforms.uRadius.value = Math.min(26, Math.min(sizeRef.w, sizeRef.h) / 2) * dpr
      program.uniforms.uLineColor.value = [lineC.r, lineC.g, lineC.b]
      program.uniforms.uBaseColor.value = [baseC.r, baseC.g, baseC.b]
      program.uniforms.uIntensity.value = 0.9 * bright
      program.uniforms.uShineSize.value = (14 * Math.PI) / 180
      program.uniforms.uShineFade.value = (40 * Math.PI) / 180
      program.uniforms.uThickness.value = 1.2 * dpr
      renderer.render({ scene: mesh })
    }
    raf = requestAnimationFrame(update)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      if (gl.canvas.parentNode === fx) fx.removeChild(gl.canvas)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])

  return fxRef
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const fxRef = useSpecularBorder(containerRef)
  const { isSupported, isListening, transcript, interimTranscript, error, start, stop, reset } = useSpeechRecognition()
  const baseValueRef = useRef('')

  // When user starts listening, capture the current textarea value as the base
  // transcript and interimTranscript are the speech results (complete state, not deltas)
  // The displayed value is: baseValue + transcript + interimTranscript
  useEffect(() => {
    if (isListening || transcript || interimTranscript) {
      setValue(baseValueRef.current + transcript + interimTranscript)
    }
  }, [transcript, interimTranscript, isListening])

  const handleSubmit = () => {
    const text = value.trim()
    if (!text || disabled) return
    if (isListening) stop()
    onSend(text)
    setValue('')
    baseValueRef.current = ''
    reset()
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const toggleMic = () => {
    if (isListening) {
      stop()
      // After stopping, the final transcript is set; merge it into the base for future edits
      baseValueRef.current = baseValueRef.current + transcript
      reset()
    } else {
      // Capture current textarea content as the base before starting
      baseValueRef.current = value
      start()
    }
  }

  return (
    <div className="max-w-[960px] mx-auto">
      {/* Error feedback */}
      {error && (
        <div className="mb-2 px-4 py-2 rounded-xl text-sm text-red-400 bg-red-500/10 border border-red-500/20 text-center">
          {error}
        </div>
      )}

      <div
        ref={containerRef}
        className="relative flex items-end gap-3 px-5 py-2.5 pr-2.5 rounded-[26px]"
        style={{
          background: 'var(--color-glass-strong)',
          border: '1px solid transparent',
          backdropFilter: 'blur(24px) saturate(150%)',
          WebkitBackdropFilter: 'blur(24px) saturate(150%)',
          boxShadow: 'inset 0 1px 0 var(--color-glass-highlight), 0 18px 50px rgba(0,0,0,0.32)',
        }}
      >
        {/* Specular border effect */}
        <div
          ref={fxRef}
          className="absolute pointer-events-none z-0"
          style={{ inset: '-20px' }}
          aria-hidden="true"
        >
        </div>

        <textarea
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={isListening ? 'Escuchando...' : 'Escribe tu pregunta...'}
          rows={1}
          className="relative z-10 flex-1 resize-none border-none outline-none bg-transparent text-[var(--color-text)] text-base leading-relaxed py-2.5 max-h-[120px] placeholder:text-[var(--color-text-faint)] disabled:opacity-50"
          aria-label="Escribe tu pregunta"
        />

        {/* Mic button — only shown if browser supports Web Speech API */}
        {isSupported && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={disabled}
            className="relative z-10 w-9 h-9 flex items-center justify-center rounded-full transition-all disabled:opacity-40 cursor-pointer"
            style={{
              color: isListening ? '#ef4444' : 'var(--color-text-muted)',
              background: isListening ? 'rgba(239, 68, 68, 0.12)' : 'transparent',
              animation: isListening ? 'pulse-mic 1.5s ease-in-out infinite' : 'none',
            }}
            aria-label={isListening ? 'Detener grabación de voz' : 'Iniciar grabación de voz'}
            title={isListening ? 'Detener' : 'Hablar'}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
            {isListening && (
              <span
                className="absolute inset-0 rounded-full"
                style={{
                  border: '2px solid rgba(239, 68, 68, 0.4)',
                  animation: 'pulse-mic 1.5s ease-in-out infinite',
                }}
                aria-hidden="true"
              />
            )}
          </button>
        )}

        <div className="relative z-10">
          <SpecularButton
            size="sm"
            radius={15}
            tint="#2f6bff"
            tintOpacity={0.15}
            blur={4}
            textColor="#ffffff"
            lineColor="#22d3ee"
            baseColor="#7c3aed"
            intensity={1.2}
            shineSize={12}
            shineFade={35}
            thickness={1.2}
            speed={0.4}
            followMouse
            proximity={200}
            autoAnimate={false}
            disabled={disabled || !value.trim()}
            onClick={handleSubmit}
            type="button"
            className="chat-send"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </SpecularButton>
        </div>
      </div>
    </div>
  )
}
