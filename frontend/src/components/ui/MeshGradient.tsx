import { useEffect, useRef } from 'react'

interface MeshGradientProps {
  colors?: string[]
  speed?: number
}

/**
 * Animated mesh gradient background for light theme.
 * Uses CSS-based animated blobs with mix-blend-mode for a soft, organic look.
 * Much lighter on GPU than WebGL — appropriate for the airy light theme.
 */
export default function MeshGradient({ colors = ['#a5b4fc', '#c4b5fd', '#67e8f9', '#fda4af'], speed = 1 }: MeshGradientProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    el.style.setProperty('--mesh-speed', `${20 / speed}s`)
  }, [speed])

  return (
    <div
      ref={containerRef}
      className="mesh-gradient-container"
      aria-hidden="true"
    >
      {colors.map((color, i) => (
        <div
          key={i}
          className={`mesh-blob mesh-blob-${i}`}
          style={{ background: `radial-gradient(circle, ${color}, transparent 65%)` }}
        />
      ))}
    </div>
  )
}
