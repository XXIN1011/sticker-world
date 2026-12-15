import { clamp, type Point, type Rect, type Piece, type Scene, type Transform } from '../core/rules'
import type { Drawing } from '../render/painter'

export function position(scene: Pick<Scene,'width' | 'height' | 'regions' | 'groupedSheets'>, rect: Rect, zoom: number, center: Point, study: Point, home: Transform) {
  if (zoom === 1) {
    return { center: study, board: home }
  }
  const { x, y, width, height } = rect
  const scale = home.scale * zoom
  const margin = scene.regions && !scene.groupedSheets ? .34 : .5
  const marginX = Math.min(scene.width / 2, width * margin / scale)
  const marginY = Math.min(scene.height / 2, height * margin / scale)
  center = {
    x: clamp(Number.isFinite(center.x) ? center.x : study.x, marginX, scene.width - marginX),
    y: clamp(Number.isFinite(center.y) ? center.y : study.y, marginY, scene.height - marginY),
  }
  const board = { x: x + width / 2 - center.x * scale, y: y + height / 2 - center.y * scale, scale }
  return { center, board }
}

export function focus(area: Rect, view: Rect, home: Transform, maxZoom: number) {
  const { x, y, width, height } = area
  return {
    center: { x: x + width / 2, y: y + height / 2 },
    zoom: clamp(Math.min(view.width / width, view.height / height) * .99 / home.scale, 1, maxZoom),
  }
}

// In detail view, use the same artwork and grip coordinates as the full sheet.
// Maximize the smallest cell over both portrait and landscape viewports.
export function arrangeSection(items: Piece[], rect: Rect): Drawing[] {
  let columns = 1, size = 0
  for (let n = 1; n <= items.length; n++) {
    const cell = Math.min(rect.width / n, rect.height / Math.ceil(items.length / n))
    if (cell > size) { columns = n; size = cell }
  }
  const cw = rect.width / columns, ch = rect.height / Math.ceil(items.length / columns)
  return items.map((piece, i) => {
    const scale = Math.min(.88 * Math.min(cw / piece.width, ch / piece.height),
      Math.max(1.25, 42 / Math.max(piece.width, piece.height)))
    const x = rect.x + (i % columns + .5) * cw - piece.width * scale / 2
    const y = rect.y + (Math.floor(i / columns) + .5) * ch - piece.height * scale / 2
    return { piece, scale, top: { x, y } }
  })
}
