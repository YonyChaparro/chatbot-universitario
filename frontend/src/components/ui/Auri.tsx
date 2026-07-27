export type AuriPose = 'idle' | 'thinking' | 'happy' | 'error' | 'celebrating'

interface AuriProps {
  pose?: AuriPose
  size?: number | string
  className?: string
}

export function Auri({ pose = 'idle', size = 120, className = '' }: AuriProps) {
  const isIdle = pose === 'idle'
  const isThinking = pose === 'thinking'
  const isHappy = pose === 'happy'
  const isError = pose === 'error'
  const isCele = pose === 'celebrating'

  const bodyAnim = isThinking
    ? 'auri-tilt 3s ease-in-out infinite'
    : isError
    ? 'auri-shake 0.5s ease-in-out infinite'
    : 'auri-float 5.5s ease-in-out infinite'

  const bodyOrigin = isThinking ? '120px 200px' : '120px 140px'

  return (
    <div className={className} style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg viewBox="0 0 240 275" width="100%" height="100%" style={{ overflow: 'visible' }} aria-label="Auri">
        <defs>
          <linearGradient id="auriRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2f6bff" />
            <stop offset="0.5" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
          <linearGradient id="auriGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.26} />
            <stop offset="1" stopColor="#ffffff" stopOpacity={0.04} />
          </linearGradient>
          <radialGradient id="auriScreen" cx="0.5" cy="0.32" r="0.95">
            <stop offset="0" stopColor="#141a3d" />
            <stop offset="1" stopColor="#05060f" />
          </radialGradient>
          <radialGradient id="auriEye" cx="0.5" cy="0.38" r="0.75">
            <stop offset="0" stopColor="#dffcff" />
            <stop offset="0.45" stopColor="#38dbef" />
            <stop offset="1" stopColor="#2f6bff" />
          </radialGradient>
          <radialGradient id="auriHalo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#7c3aed" stopOpacity={0.5} />
            <stop offset="1" stopColor="#7c3aed" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="auriAmber" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#f5b23d" stopOpacity={0.5} />
            <stop offset="1" stopColor="#f5b23d" stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="120" cy="258" rx="66" ry="12" fill="#05060f" opacity={0.5} style={{ transformOrigin: '120px 258px', animation: 'auri-shadow 5.5s ease-in-out infinite' }} />

        {/* Halo / Aura */}
        {isError ? (
          <circle cx="120" cy="150" r="118" fill="url(#auriAmber)" />
        ) : (
          <circle cx="120" cy="150" r="118" fill="url(#auriHalo)" style={{ animation: 'auri-glow 4s ease-in-out infinite' }} />
        )}

        <g style={{ transformOrigin: bodyOrigin, animation: bodyAnim }}>
          {/* Graduation cap */}
          <g style={{ transformOrigin: '120px 42px' }}>
            <polygon points="120,20 160,40 120,60 80,40" fill="url(#auriRim)" />
            <polygon points="120,20 160,40 120,60 80,40" fill="#ffffff" opacity={0.12} />
            <path d="M100,50 L140,50 L134,70 Q120,76 106,70 Z" fill="#1a1f45" />
            <circle cx="120" cy="40" r="4" fill="#ffd77a" />
            <g style={{ transformOrigin: '120px 40px', animation: 'auri-tassel 3.2s ease-in-out infinite' }}>
              <path d="M120,40 C150,44 160,52 160,66" stroke="#ffd77a" strokeWidth="2.4" fill="none" />
              <circle cx="160" cy="70" r="5" fill="#ffd77a" />
              <circle cx="160" cy="70" r="5" fill="#ffffff" opacity={0.25} />
            </g>
          </g>

          {/* Side ears */}
          <rect x="34" y="128" width="14" height="46" rx="7" fill="url(#auriRim)" />
          <rect x="192" y="128" width="14" height="46" rx="7" fill="url(#auriRim)" />

          {/* Body */}
          <rect x="48" y="66" width="144" height="146" rx="46" fill="url(#auriRim)" />
          <rect x="52" y="70" width="136" height="138" rx="42" fill="url(#auriGlass)" />
          <rect x="52" y="70" width="136" height="138" rx="42" fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth="1.5" />
          <path d="M70,78 Q120,72 170,78" stroke="#ffffff" strokeOpacity={0.5} strokeWidth="3" fill="none" strokeLinecap="round" />

          {/* Face screen */}
          <rect x="64" y="92" width="112" height="92" rx="34" fill="url(#auriScreen)" />
          <rect x="64" y="92" width="112" height="92" rx="34" fill="none" stroke="#22d3ee" strokeOpacity={0.25} strokeWidth="1.5" />

          {/* FACE: IDLE */}
          {isIdle && (
            <>
              <g style={{ transformOrigin: '120px 132px', animation: 'auri-blink 4.4s ease-in-out infinite' }}>
                <circle cx="101" cy="132" r="13" fill="url(#auriEye)" />
                <circle cx="139" cy="132" r="13" fill="url(#auriEye)" />
                <circle cx="97" cy="127" r="4" fill="#ffffff" opacity={0.9} />
                <circle cx="135" cy="127" r="4" fill="#ffffff" opacity={0.9} />
              </g>
              <path d="M104,158 Q120,169 136,158" stroke="#38dbef" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            </>
          )}

          {/* FACE: THINKING */}
          {isThinking && (
            <>
              <circle cx="102" cy="126" r="10" fill="url(#auriEye)" />
              <circle cx="138" cy="126" r="10" fill="url(#auriEye)" />
              <circle cx="105" cy="122" r="3.4" fill="#ffffff" />
              <circle cx="141" cy="122" r="3.4" fill="#ffffff" />
              <path d="M110,160 L130,160" stroke="#38dbef" strokeWidth="4" fill="none" strokeLinecap="round" />
            </>
          )}

          {/* FACE: HAPPY */}
          {isHappy && (
            <>
              <path d="M90,132 Q101,120 112,132" stroke="#38dbef" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M128,132 Q139,120 150,132" stroke="#38dbef" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M100,150 Q120,172 140,150 Z" fill="#38dbef" opacity={0.9} />
              <ellipse cx="88" cy="150" rx="8" ry="5" fill="#ff7ac8" opacity={0.45} />
              <ellipse cx="152" cy="150" rx="8" ry="5" fill="#ff7ac8" opacity={0.45} />
            </>
          )}

          {/* FACE: ERROR */}
          {isError && (
            <>
              <path d="M92,124 L110,140 M110,124 L92,140" stroke="#f5b23d" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              <path d="M130,124 L148,140 M148,124 L130,140" stroke="#f5b23d" strokeWidth="4.5" fill="none" strokeLinecap="round" />
              <path d="M104,164 Q112,156 120,164 T136,164" stroke="#f5b23d" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M170,116 q5,9 0,14 q-5,-5 0,-14 Z" fill="#38dbef" />
            </>
          )}

          {/* FACE: CELEBRATING */}
          {isCele && (
            <>
              <path d="M90,130 Q101,118 112,130" stroke="#38dbef" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M128,130 Q139,118 150,130" stroke="#38dbef" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M98,146 Q120,176 142,146 Z" fill="#38dbef" />
              <path d="M104,162 Q120,172 136,162" fill="#ff7ac8" />
            </>
          )}

          {/* Hands */}
          {!isCele ? (
            <>
              <circle cx="52" cy="196" r="13" fill="url(#auriRim)" />
              <circle cx="188" cy="196" r="13" fill="url(#auriRim)" />
            </>
          ) : (
            <>
              <circle cx="44" cy="120" r="13" fill="url(#auriRim)" style={{ transformOrigin: '44px 120px', animation: 'auri-bounce 0.9s ease-in-out infinite' }} />
              <circle cx="196" cy="120" r="13" fill="url(#auriRim)" style={{ transformOrigin: '196px 120px', animation: 'auri-bounce 0.9s ease-in-out infinite 0.2s' }} />
            </>
          )}
        </g>

        {/* Thinking dots */}
        {isThinking && (
          <g>
            <circle cx="176" cy="70" r="5" fill="#38dbef" style={{ animation: 'auri-dot 1.3s ease-in-out infinite' }} />
            <circle cx="192" cy="62" r="6" fill="#7c3aed" style={{ animation: 'auri-dot 1.3s ease-in-out infinite 0.18s' }} />
            <circle cx="210" cy="52" r="7" fill="#2f6bff" style={{ animation: 'auri-dot 1.3s ease-in-out infinite 0.36s' }} />
          </g>
        )}

        {/* Confetti */}
        {isCele && (
          <g>
            <rect x="60" y="40" width="7" height="7" rx="1.5" fill="#38dbef" style={{ transformOrigin: 'center', animation: 'auri-conf 1.8s linear infinite' }} />
            <rect x="120" y="30" width="7" height="7" rx="1.5" fill="#ffd77a" style={{ transformOrigin: 'center', animation: 'auri-conf 2.1s linear infinite 0.3s' }} />
            <rect x="176" y="42" width="7" height="7" rx="1.5" fill="#ff7ac8" style={{ transformOrigin: 'center', animation: 'auri-conf 1.6s linear infinite 0.6s' }} />
            <rect x="92" y="34" width="6" height="6" rx="1.5" fill="#7c3aed" style={{ transformOrigin: 'center', animation: 'auri-conf 2s linear infinite 0.9s' }} />
            <rect x="150" y="36" width="6" height="6" rx="1.5" fill="#2f6bff" style={{ transformOrigin: 'center', animation: 'auri-conf 1.9s linear infinite 1.2s' }} />
          </g>
        )}
      </svg>
    </div>
  )
}
