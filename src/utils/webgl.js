/**
 * True when the browser can create a WebGL context. Kept apart from the 3D
 * module so the check does not download Three.js on devices without WebGL.
 * @returns {boolean}
 */
export function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return false
    // Free the test context right away: browsers cap live contexts per page.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
