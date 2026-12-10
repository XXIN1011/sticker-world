const paths = {
  album: '<path d="M5 3h14a2 2 0 0 1 2 2v15H6a3 3 0 0 1 0-6h15M5 3a2 2 0 0 0-2 2v12m6-9h7"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  left: '<path d="m14 5-7 7 7 7"/>',
  right: '<path d="m10 5 7 7-7 7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 5-5 5 5 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1"/>',
  hint: '<path d="M9 19h6m-5 3h4m-5-6v-2.2A6 6 0 1 1 15 14v2z"/>',
  notice: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5m0 3.1v.4"/>',
  undo: '<path d="M4 11h11a5 5 0 1 1 0 10h-3M8 7l-4 4 4 4"/>',
  restart: '<path d="M4 11a8 8 0 1 1 2.4 6.7M4 5v6h6"/>',
  return: '<path d="M5 10h14l-1 9H6l-1-9Zm7 4V3m-4 4 4-4 4 4"/>',
  plus: '<path d="M4 12h16m-8-8v16"/>',
  minus: '<path d="M4 12h16"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  stickers: '<path d="M11 4H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5m1-16h6a3 3 0 0 1 3 3v5l-8 8v-6a2 2 0 0 1 2-2h6M8 8l2 3-2 3-2-3z"/>',
  tools: '<path d="m4 21 8-12m-8 12 12-8M12 9l4-6 2 2-6 9m4-1 5-5-2-2-6 6"/><path d="M6 3v6M3 6h6"/>',
  layers: '<path d="m12 2 10 6-10 6L2 8l10-6Zm-9 10 9 5 9-5M3 16l9 6 9-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
} as const

export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
