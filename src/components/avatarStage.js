/**
 * 3D stage: a dashed, generic silhouette inside an AR viewfinder.
 * It is a placeholder, not a representation of the user. In Mi cuerpo the
 * Three.js canvas is laid over it (the corners and background stay as the
 * frame, the silhouette shows only while loading or when 3D is unavailable);
 * Home still shows it as is. Decorative only (aria-hidden); the surrounding
 * card carries the text that explains the state.
 *
 * @param {object} [options]
 * @param {'compact' | 'full'} [options.size='full']
 * @returns {string} HTML
 */
export function avatarStage({ size = 'full' } = {}) {
  return `
    <div class="stage stage--${size}" aria-hidden="true">
      <span class="stage__corner stage__corner--tl"></span>
      <span class="stage__corner stage__corner--tr"></span>
      <span class="stage__corner stage__corner--bl"></span>
      <span class="stage__corner stage__corner--br"></span>
      <svg class="stage__figure" viewBox="150 84 212 380" focusable="false">
        <ellipse class="stage__floor" cx="256" cy="446" rx="96" ry="14" />
        <path class="stage__ring stage__ring--back" d="M184 262 A72 14 0 0 1 328 262" />
        <circle class="stage__silhouette" cx="256" cy="116" r="22" />
        <path class="stage__silhouette" d="M246 146 L244 153 L234 156 L224 162 L208 168 L190 226 L174 286 L172 298 L184 300 L188 288 L204 232 L216 190 L227 198 L231 232 L226 262 L224 290 L228 300 L236 360 L238 432 L234 444 L252 444 L250 432 L252 362 L254 306 L256 302 L258 306 L260 362 L262 432 L260 444 L278 444 L274 432 L276 360 L284 300 L288 290 L286 262 L281 232 L285 198 L296 190 L308 232 L324 288 L328 300 L340 298 L338 286 L322 226 L304 168 L288 162 L278 156 L268 153 L266 146 Z" />
        <path class="stage__ring" d="M184 262 A72 14 0 0 0 328 262" />
        <path class="stage__ticks" d="M324.5 262.3v8 M314.2 266.2v8 M298.3 269.3v8 M278.2 271.3v8 M256.0 272.0v8 M233.8 271.3v8 M213.7 269.3v8 M197.8 266.2v8 M187.5 262.3v8" />
      </svg>
    </div>
  `
}
