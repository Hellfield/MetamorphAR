/**
 * Original rounded line icons (24x24, stroke-based), drawn for MetamorphAR.
 * Icons are decorative: the element that uses them must provide a visible
 * text label or an aria-label.
 */
const paths = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
  body:
    '<circle cx="12" cy="4.75" r="2.25"/>' +
    '<path d="M6 9.5c2 .8 4 1.2 6 1.2s4-.4 6-1.2"/>' +
    '<path d="M10 10.6 9.5 15l-1 6M14 10.6l.5 4.4 1 6M9.6 15h4.8"/>',
  progress: '<path d="M4 4v16h16"/><path d="m7.5 15 3.5-4 3 2.5L19 8"/>',
  workouts:
    '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
  profile: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15 9-2 4-4 2 2-4z"/>',
  plus: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  ar:
    '<path d="M12 3.5 19.5 7.75v8.5L12 20.5l-7.5-4.25v-8.5z"/>' +
    '<path d="M4.5 7.75 12 12l7.5-4.25M12 12v8.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert:
    '<path d="M10.5 4.6 3.1 17.5A1.6 1.6 0 0 0 4.5 20h15a1.6 1.6 0 0 0 1.4-2.5L13.5 4.6a1.7 1.7 0 0 0-3 0z"/>' +
    '<path d="M12 9.5v4.5M12 17h.01"/>',
}

/**
 * @param {keyof typeof paths} name
 * @param {number} [size=24]
 * @returns {string} SVG markup
 */
export function icon(name, size = 24) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name] ?? ''}</svg>`
}
