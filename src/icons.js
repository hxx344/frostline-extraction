const icons = {
  crate: '<path d="m2 7 10-5 10 5v11l-10 5-10-5zM2 7l10 5 10-5m-10 5v11M7 5l10 5v4"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3"/>',
  sort: '<path d="M2 4h11M2 9h8M2 14h5m11-9v16m-5-5 5 5 5-5"/>',
  rotate: '<path d="M4 14a8 8 0 1 0 1-6M4 3v6h6"/><path d="m8 13 5-5 3 3-5 5z"/>',
  arrows: '<path d="M3 7h18l-4-4m4 14H3l4 4"/>',
  down: '<path d="M12 2v14m-5-5 5 5 5-5M3 17v4h18v-4"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v2z"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2.5"/>',
  risk: '<path d="M12 2 1 21h22L12 2ZM12 9v5m0 2v2"/>',
  credit:
    '<path d="M3 6.7 12 2l9 4.7v10.5L12 22l-9-4.8z"/><path d="m8 9 9-1-2 3h-4v2l4 .2 1.8 2-8.8.4z" stroke="none" fill="currentColor"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6"/>',
  settings:
    '<path d="m9.5 4 .7-2h3.6l.7 2 2.3 1.3 2.1-.5 1.9 3.4-1.6 1.7v4.2l1.6 1.7-1.9 3.4-2.1-.5-2.3 1.3-.7 2h-3.6l-.7-2-2.3-1.3-2.1.5-1.9-3.4 1.6-1.7V9.9L3.2 8.2l1.9-3.4 2.1.5z"/><circle cx="12" cy="12" r="3.5"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  map: '<path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15"/>',
  keyboard:
    '<rect x="1.5" y="5" width="21" height="14" rx="1"/><path d="M5 9h1m2 0h1m2 0h1m2 0h1m2 0h1M5 12h1m2 0h1m2 0h1m2 0h1m2 0h1m-10 3h8"/>',
  ice: '<path d="M12 1v22m9.5-16.5-19 11m0-11 19 11M9 3l3 3 3-3m0 18-3-3-3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  arrow: '<path d="m5 3 9 9-9 9m8-18 9 9-9 9"/>',
  pack: '<path d="M9 5V2h6v3M5 9a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v12H5ZM5 13h14M8 15v2M2 12v7h3m14 0h3v-7"/>',
  shield: '<path d="m12 2 8.6 3v6q-1 7-8.6 11-7.6-4-8.6-11V5zM12 6v11"/>',
  bolt: '<path d="m14 2-11 12h8l-1 8 11-13h-8z"/>',
  battery: '<path d="M6 5h12v17H6zM10 2h4M9 12l3-3v9l3-3"/>',
  plate: '<path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
  chip: '<path d="M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m0 14v3m-6-3v3M2 9h3m-3 6h3m14 0h3m-3-6h3"/>',
  crystal: '<path d="m12 2 8 7-8 13L4 9zM4 9h16M12 2l-3 7 3 13 3-13z"/>',
  drone: '<path d="M6 7h12v10H6zM2 6v8h4m12 0h4V6M6 9H2m16 0h4M10 20h4"/><circle cx="12" cy="12" r="2"/>',
  exit: '<path d="M13 5V2H3v20h10v-3M8 12h14m-6-6 6 6-6 6"/>',
  reticle: '<circle cx="12" cy="12" r="8"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
  scan: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M2 12h20"/>',
  plus: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  pause: '<path d="M7 5v14M17 5v14"/>',
  check: '<path d="m4 13 6 6L21 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 6v2m0 3v7"/>',
  drop: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
}
icons.gear = icons.settings
export const icon = (name, cls = '') =>
  '<svg aria-hidden="true" class="ic ' +
  cls +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="square">' +
  icons[name] +
  '</svg>'
export function insertIcons(node) {
  node.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
}
