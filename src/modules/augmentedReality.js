/**
 * WebXR augmented reality capability check.
 *
 * This module only checks whether the current browser and device advertise
 * support for immersive AR; it never requests camera permission or starts an
 * XR session (isSessionSupported never prompts the user). Session handling
 * arrives with the AR integration (v0.8.0, early spike planned before).
 */

/** @typedef {'insecure' | 'no-webxr' | 'unsupported' | 'supported' | 'error'} ArSupportStatus */

/**
 * Checks whether WebXR immersive-ar is supported in the current environment.
 * Does not request camera permission or start a session.
 *
 * @returns {Promise<ArSupportStatus>}
 */
export async function checkArSupport() {
  if (!window.isSecureContext) return 'insecure'
  if (!('xr' in navigator) || !navigator.xr) return 'no-webxr'
  try {
    return (await navigator.xr.isSessionSupported('immersive-ar')) ? 'supported' : 'unsupported'
  } catch {
    return 'error'
  }
}

/**
 * User-facing Spanish status notices for each WebXR capability check outcome.
 * Even when compatible, the copy makes clear that AR is not implemented yet.
 *
 * @type {Record<ArSupportStatus, { tone: 'info' | 'warning', title: string, text: string }>}
 */
export const AR_SUPPORT_MESSAGES = {
  insecure: {
    tone: 'warning',
    title: 'Se necesita una conexión segura',
    text: 'La realidad aumentada solo funciona en páginas servidas con HTTPS.',
  },
  'no-webxr': {
    tone: 'info',
    title: 'Navegador sin WebXR',
    text: 'Este navegador no ofrece WebXR, la tecnología que usará la realidad aumentada. La vista 3D seguirá disponible.',
  },
  unsupported: {
    tone: 'info',
    title: 'Realidad aumentada no compatible',
    text: 'Este dispositivo o navegador no admite realidad aumentada con WebXR. La vista 3D seguirá disponible.',
  },
  supported: {
    tone: 'info',
    title: 'Dispositivo compatible',
    text: 'Tu dispositivo y navegador admiten realidad aumentada con WebXR, pero esta función todavía no está implementada.',
  },
  error: {
    tone: 'warning',
    title: 'No se pudo comprobar la compatibilidad',
    text: 'Ocurrió un error al consultar WebXR. La vista 3D seguirá disponible.',
  },
}
