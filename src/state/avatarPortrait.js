/**
 * Portrait of the person's avatar for Home, kept in memory while the app is
 * open: coming back to Home does not load Three.js or draw it again. Nothing is
 * written to the device; a reload draws it from the saved records.
 */

/**
 * @typedef {import('../modules/avatarPortrait.js').AvatarPortrait} AvatarPortrait
 * @typedef {import('../modules/avatarScene.js').Measurements} Measurements
 */

/** @type {{ key: string, portrait: Promise<AvatarPortrait> } | null} */
let latest = null

/**
 * @param {Measurements} measurements
 * @returns {Promise<AvatarPortrait>}
 */
export function getAvatarPortrait(measurements) {
  const key = JSON.stringify(measurements)
  if (latest?.key !== key) {
    const portrait = import('../modules/avatarPortrait.js').then(({ drawAvatarPortrait }) =>
      drawAvatarPortrait(measurements),
    )
    latest = { key, portrait }
    portrait.catch(() => {
      if (latest?.portrait === portrait) latest = null // try again on the next visit
    })
  }
  return latest.portrait
}

/** For when the person deletes their data. */
export function clearAvatarPortrait() {
  latest = null
}
