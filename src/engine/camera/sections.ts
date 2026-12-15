import type { Piece, Progress, Rect, Scene } from '../core/rules'

export function denseSheet(scene: Scene, page: number, view: Rect) {
  const paper = scene.pages[page]
  const scale = Math.min(view.width / paper.width, view.height / paper.height)
  const pieces = scene.pieces.filter(p => p.page === page)
  const small = pieces.filter(p => Math.min(p.width, p.height) * p.sheet[2] * scale < 18)
  return pieces.length >= 20 && small.length >= pieces.length / 2
}

// Keep a section's cells stable as stickers are removed and the device rotates.
export function sheetGroups(scene: Scene, compact: boolean) {
  if (!scene.groupedSheets) return []
  return scene.pages.flatMap((_, page) => (scene.regions ?? []).flatMap(region => {
    const pieces = scene.pieces.filter(p => p.page === page && p.region === region.id)
    if (!pieces.length) return []
    const parts = compact ? Math.ceil(pieces.length / 16) : 1
    const perPart = Math.ceil(pieces.length / parts)
    return Array.from({length: parts}, (_, part) => ({
      page, id: region.id, part,
      label: region.label + (parts > 1 ? ' ' + (part + 1) + '/' + parts : ''),
      pieces: pieces.slice(part * perPart, (part + 1) * perPart),
    }))
  }))
}

// The authored framing can be smaller than the final cutouts after an art revision.
export function sectionBounds(bounds: Rect, pieces: Piece[]): Rect {
  const x = Math.min(bounds.x, ...pieces.map(p => p.target[0]))
  const y = Math.min(bounds.y, ...pieces.map(p => p.target[1]))
  return {
    x, y,
    width: Math.max(bounds.x + bounds.width, ...pieces.map(p => p.target[0] + p.width)) - x,
    height: Math.max(bounds.y + bounds.height, ...pieces.map(p => p.target[1] + p.height)) - y,
  }
}

export function sheetNavigation(scene: Scene, compact: boolean) {
  const sections = sheetGroups(scene, compact)
  const byPage = scene.pages.map((_, page) => scene.pieces.filter(piece => piece.page === page))
  function sectionIndex(state: Progress) {
    const same = (s: typeof sections[number]) => s.page === state.page && s.id === state.section
    const index = sections.findIndex(s => same(s) && s.part === (state.sectionPart ?? 0))
    return index >= 0 ? index : sections.findIndex(same)
  }
  function toggle(state: Progress, area: string) {
    if (state.section) return
    const pieces = byPage[state.page]
    const available = pieces.filter(p => !state.placed.includes(p.id))
    const entry = available.find(p => p.region === area) ?? available[0] ?? pieces[0]
    return sections.find(s => s.pieces.includes(entry))
  }
  function target(state: Progress, next: number, area: string, section?: string) {
    if (section) return section
    if (scene.groupedSheets) return ''
    const region = scene.pages[next].region
    if (region && scene.pages[state.page].region !== region && area !== region) return region
  }
  return { sections, byPage, sectionIndex, toggle, target }
}
