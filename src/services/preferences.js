/**
 * Non-sensitive UI preferences (e.g. whether the onboarding flow was completed).
 * Only non-sensitive UI preferences live here; body data will go to IndexedDB
 * (v0.3.0), never localStorage.
 */

// Keeps the app's former name so nobody sees the onboarding again after the rename.
const ONBOARDING_COMPLETED_KEY = 'metamorphar:onboardingCompleted'

// In-memory fallback used when localStorage is unavailable (e.g. restricted
// storage contexts), so the first-launch flow still works for the session.
let memoryOnboardingCompleted = false
let useMemoryFallback = false

/**
 * Returns whether the user has completed or skipped the onboarding flow.
 * @returns {boolean}
 */
export function isOnboardingCompleted() {
  if (useMemoryFallback) return memoryOnboardingCompleted
  try {
    return window.localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true'
  } catch {
    useMemoryFallback = true
    return memoryOnboardingCompleted
  }
}

/**
 * Persists whether the onboarding flow has been completed.
 * Removes the storage key when set to false.
 * @param {boolean} value
 */
export function setOnboardingCompleted(value) {
  const completed = Boolean(value)
  memoryOnboardingCompleted = completed
  try {
    if (completed) {
      window.localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true')
    } else {
      window.localStorage.removeItem(ONBOARDING_COMPLETED_KEY)
    }
    useMemoryFallback = false
  } catch {
    useMemoryFallback = true
  }
}

/**
 * Clears all stored UI preferences on this device.
 */
export function clearPreferences() {
  memoryOnboardingCompleted = false
  try {
    window.localStorage.removeItem(ONBOARDING_COMPLETED_KEY)
    useMemoryFallback = false
  } catch {
    useMemoryFallback = true
  }
}
