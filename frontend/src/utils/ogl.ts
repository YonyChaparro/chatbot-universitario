import { Renderer } from 'ogl'

/**
 * Creates an ogl Renderer, or returns null when the browser has no WebGL context. ogl logs the
 * failure and then throws inside its constructor, which would unmount the whole React tree if
 * it escaped an effect. Callers skip their WebGL effect when this returns null.
 */
export function createOglRenderer(options: ConstructorParameters<typeof Renderer>[0]): Renderer | null {
  try {
    const renderer = new Renderer(options)
    return renderer.gl ? renderer : null
  } catch {
    return null
  }
}
