import idleImg from '../../assets/auri/auri-idle.png'
import thinkingImg from '../../assets/auri/auri-thinking.png'
import happyImg from '../../assets/auri/auri-happy.png'
import errorImg from '../../assets/auri/auri-error.png'
import celebratingImg from '../../assets/auri/auri-celebrating.png'

export type AuriPose = 'idle' | 'thinking' | 'happy' | 'error' | 'celebrating'

interface AuriProps {
  pose?: AuriPose
  size?: number | string
  className?: string
}

const POSE_IMAGES: Record<AuriPose, string> = {
  idle: idleImg,
  thinking: thinkingImg,
  happy: happyImg,
  error: errorImg,
  celebrating: celebratingImg,
}

export function Auri({ pose = 'idle', size = 120, className = '' }: AuriProps) {
  const isThinking = pose === 'thinking'
  const isError = pose === 'error'

  const bodyAnim = isThinking
    ? 'auri-tilt 3s ease-in-out infinite'
    : isError
    ? 'auri-shake 0.5s ease-in-out infinite'
    : 'auri-float 5.5s ease-in-out infinite'

  // Pivote de la inclinación cerca de la base del cuerpo (mismo criterio que la versión SVG).
  const bodyOrigin = isThinking ? '50% 73%' : '50% 51%'

  return (
    <div
      className={className}
      role="img"
      aria-label="Auri"
      style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <img
        src={POSE_IMAGES[pose]}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
          userSelect: 'none',
          transformOrigin: bodyOrigin,
          animation: bodyAnim,
        }}
      />
    </div>
  )
}
