import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Loaded only through React.lazy from AuriHero, so three.js stays out of the entry chunk.

interface AuriSceneProps {
  modelUrl: string
  size: number
  /** Called when WebGL, the model load, or the context fails. The parent swaps in the PNG. */
  onFail: () => void
}

const MODEL_EXTENT = 2.4 // largest model dimension in scene units
const CAMERA_DISTANCE = 6
const FOLLOW_RANGE_PX = 320 // cursor distance from the mascot that produces a full tilt
const MAX_YAW = 0.5 // radians
const MAX_PITCH = 0.22 // radians
const DRAG_SENSITIVITY = 0.01 // radians per pixel dragged
const DRAG_RETURN_RATE = 1.2 // per second; a drag offset fades back toward pointer follow
const FOLLOW_SMOOTHING = 5 // per second; higher reacts faster
const FLOAT_SPEED = 1.6 // rad/s of the idle bob
const FLOAT_HEIGHT = 0.06 // scene units

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function disposeObject(root: THREE.Object3D) {
  root.traverse(node => {
    if (node instanceof THREE.Mesh) {
      node.geometry.dispose()
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      materials.forEach(material => material.dispose())
    }
  })
}

export default function AuriScene({ modelUrl, size, onFail }: AuriSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onFailRef = useRef(onFail)

  useEffect(() => {
    onFailRef.current = onFail
  }, [onFail])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      onFailRef.current()
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(size, size)
    renderer.setClearColor(0x000000, 0)
    const canvas = renderer.domElement
    canvas.style.display = 'block'
    // Vertical touch scrolling stays with the page; horizontal drags rotate the mascot.
    canvas.style.touchAction = 'pan-y'
    canvas.style.cursor = 'grab'
    container.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
    camera.position.set(0, 0, CAMERA_DISTANCE)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x4b5573, 1.8))
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6)
    keyLight.position.set(2, 3, 4)
    scene.add(keyLight)

    // The pivot carries the pointer tilt and the idle float. The model inside is centered on it.
    const pivot = new THREE.Group()
    scene.add(pivot)

    let model: THREE.Object3D | null = null
    let disposed = false

    const onLoaded = (gltf: { scene: THREE.Group }) => {
      if (disposed) {
        disposeObject(gltf.scene)
        return
      }
      const root = gltf.scene
      const box = new THREE.Box3().setFromObject(root)
      const center = box.getCenter(new THREE.Vector3())
      const extent = box.getSize(new THREE.Vector3())
      const scale = MODEL_EXTENT / Math.max(extent.x, extent.y, extent.z, 1e-6)
      root.scale.setScalar(scale)
      root.position.copy(center).multiplyScalar(-scale)
      pivot.add(root)
      model = root
    }

    new GLTFLoader().load(
      modelUrl,
      onLoaded,
      undefined,
      () => {
        if (!disposed) onFailRef.current()
      },
    )

    // Pointer state. `pointer` is the cursor offset in -1..1; `dragYaw` is the accumulated drag.
    const pointer = { x: 0, y: 0 }
    const current = { yaw: 0, pitch: 0 }
    let dragYaw = 0
    let dragging = false
    let lastDragX = 0

    const onWindowPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || dragging) return
      const rect = canvas.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      pointer.x = clamp((event.clientX - cx) / FOLLOW_RANGE_PX, -1, 1)
      pointer.y = clamp((event.clientY - cy) / FOLLOW_RANGE_PX, -1, 1)
    }
    const onPointerLeaveWindow = () => {
      pointer.x = 0
      pointer.y = 0
    }
    const onPointerDown = (event: PointerEvent) => {
      dragging = true
      lastDragX = event.clientX
      canvas.style.cursor = 'grabbing'
      canvas.setPointerCapture(event.pointerId)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      dragYaw += (event.clientX - lastDragX) * DRAG_SENSITIVITY
      lastDragX = event.clientX
    }
    const endDrag = (event: PointerEvent) => {
      if (!dragging) return
      dragging = false
      canvas.style.cursor = 'grab'
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }
    const onContextLost = (event: Event) => {
      event.preventDefault()
      if (!disposed) onFailRef.current()
    }

    window.addEventListener('pointermove', onWindowPointerMove)
    document.documentElement.addEventListener('mouseleave', onPointerLeaveWindow)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', endDrag)
    canvas.addEventListener('pointercancel', endDrag)
    canvas.addEventListener('webglcontextlost', onContextLost)

    let raf = 0
    const start = performance.now()
    let last = start
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      if (document.hidden) return

      const t = (now - start) / 1000
      if (!dragging) dragYaw *= Math.exp(-DRAG_RETURN_RATE * dt)

      const ease = 1 - Math.exp(-FOLLOW_SMOOTHING * dt)
      current.yaw += (pointer.x * MAX_YAW + dragYaw - current.yaw) * ease
      current.pitch += (pointer.y * MAX_PITCH - current.pitch) * ease

      pivot.rotation.set(current.pitch, current.yaw + Math.sin(t * 0.6) * 0.04, 0)
      pivot.position.y = Math.sin(t * FLOAT_SPEED) * FLOAT_HEIGHT

      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onWindowPointerMove)
      document.documentElement.removeEventListener('mouseleave', onPointerLeaveWindow)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', endDrag)
      canvas.removeEventListener('pointercancel', endDrag)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      if (model) disposeObject(model)
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }, [modelUrl, size])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Auri"
      style={{ width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    />
  )
}
