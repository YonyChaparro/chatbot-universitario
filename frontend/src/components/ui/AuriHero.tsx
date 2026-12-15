import { lazy, Suspense, useState } from 'react'
import { Auri } from './Auri'
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { supportsWebGL } from '../../utils/webgl'
import modelUrl from '../../assets/auri/auri.glb?url'

// Separate chunk: three.js is downloaded only when this renders, which is never when the
// user prefers reduced motion or WebGL is unavailable.
const AuriScene = lazy(() => import('./AuriScene'))

interface AuriHeroProps {
  size?: number
}

/** Interactive 3D Auri for the welcome screen. Falls back to the PNG pose when it cannot run. */
export function AuriHero({ size = 160 }: AuriHeroProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [webgl] = useState(supportsWebGL)
  const [failed, setFailed] = useState(false)
  const fallback = <Auri pose="happy" size={size} />

  if (reducedMotion || !webgl || failed) return fallback

  return (
    <Suspense fallback={fallback}>
      <AuriScene modelUrl={modelUrl} size={size} onFail={() => setFailed(true)} />
    </Suspense>
  )
}
