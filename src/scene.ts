import data from './bakery/scene.json'

export type Point = { x: number; y: number }
export type Rect = Point & { width: number; height: number }
export type Transform = Point & { scale: number }
export type Piece = {
  id: string; name: string; image: string; width: number; height: number
  target: number[]; anchor: number[]; layer: number; requires: string[]
  page: number; sheet: number[]; pick: number[]; tolerance?: number; snapLimit?: number
}
export const scene = { ...data, pieces: data.pieces as Piece[] }
export const byId = new Map(scene.pieces.map(piece => [piece.id, piece]))
export const layers = [...scene.pieces].sort((a, b) => a.layer - b.layer)
export const asset = (file: string) => `${import.meta.env.BASE_URL}bakery/${file}`
export const point = ([x, y]: number[]): Point => ({ x, y })
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const forward = (p: Point, t: Transform): Point => ({ x: t.x + p.x * t.scale, y: t.y + p.y * t.scale })
export const inverse = (p: Point, t: Transform): Point => ({ x: (p.x - t.x) / t.scale, y: (p.y - t.y) / t.scale })
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y })
export const contains = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export function fit(rect: Rect, width: number, height: number): Transform {
  const scale = Math.min(rect.width / width, rect.height / height)
  return { scale, x: rect.x + (rect.width - width * scale) / 2, y: rect.y + (rect.height - height * scale) / 2 }
}

export function heldTop(tip: Point, grip: Point, scale: number): Point {
  return { x: tip.x - grip.x * scale, y: tip.y - grip.y * scale }
}

export function withinSnap(piece: Piece, at: Point, board: Transform, touch: boolean) {
  const anchor = point(piece.anchor)
  const error = distance(forward(add(at, anchor), board), forward(add(point(piece.target), anchor), board))
  const radius = Math.min(touch ? 20 : 14, (piece.snapLimit ?? Infinity) * board.scale)
  return error <= radius
}

export function snap(piece: Piece, at: Point, board: Transform, touch: boolean, placed: ReadonlySet<string>) {
  if (!withinSnap(piece, at, board, touch)) return { kind: 'rest' } as const
  const prerequisite = piece.requires.find(id => !placed.has(id))
  return prerequisite ? { kind: 'blocked', prerequisite } as const : { kind: 'place' } as const
}

export function covering(piece: Piece, placed: ReadonlySet<string>) {
  return layers.findLast(candidate => placed.has(candidate.id) && candidate.requires.includes(piece.id))
}

export type Action = { id: string; kind: 'place' | 'remove' }
export type Progress = {
  placed: string[]; history: Action[]; page: number; completedAt: number | null
  collectedAt: number | null; updatedAt: number
}
export const fresh = (): Progress => ({ placed: [], history: [], page: 0, completedAt: null, collectedAt: null, updatedAt: 0 })

function withPlacement(state: Progress, action: Action, now: number): Progress {
  const placed = new Set(state.placed)
  if (action.kind === 'place') placed.add(action.id)
  else placed.delete(action.id)
  const done = placed.size === scene.pieces.length
  return { ...state, placed: [...placed], completedAt: done ? state.completedAt ?? now : null,
    collectedAt: done ? state.collectedAt : null, updatedAt: now }
}

export function commit(state: Progress, action: Action, now = Date.now()): Progress {
  const piece = byId.get(action.id)
  const placed = new Set(state.placed)
  if (!piece) return state
  if (action.kind === 'place' && (placed.has(action.id) || piece.requires.some(id => !placed.has(id)))) return state
  if (action.kind === 'remove' && (!placed.has(action.id) || covering(piece, placed))) return state
  return { ...withPlacement(state, action, now), history: [...state.history, action] }
}

export function undo(state: Progress, now = Date.now()): Progress {
  const last = state.history.at(-1)
  if (!last) return state
  return { ...withPlacement(state, { id: last.id, kind: last.kind === 'place' ? 'remove' : 'place' }, now),
    history: state.history.slice(0, -1) }
}

export function restore(raw: Partial<Progress> | undefined): Progress {
  if (!raw) return fresh()
  let rebuilt = fresh()
  const valid = new Set((Array.isArray(raw.placed) ? raw.placed : []).filter(id => byId.has(id)))
  if (Array.isArray(raw.history)) {
    for (const action of raw.history) {
      if (action && (action.kind === 'place' || action.kind === 'remove')) rebuilt = commit(rebuilt, action, 1)
    }
  }
  if (valid.size !== rebuilt.placed.length || rebuilt.placed.some(id => !valid.has(id))) {
    rebuilt = fresh()
    let changed = true
    while (changed) {
      const oldSize = rebuilt.placed.length
      for (const piece of scene.pieces) {
        if (valid.has(piece.id)) rebuilt = commit(rebuilt, { id: piece.id, kind: 'place' }, 1)
      }
      changed = rebuilt.placed.length > oldSize
    }
    rebuilt.history = []
  }
  const time = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0
  const completedAt = rebuilt.placed.length === scene.pieces.length ? raw.completedAt || time || 1 : null
  return { ...rebuilt, page: Number.isInteger(raw.page) ? clamp(raw.page!, 0, scene.pages.length - 1) : 0,
    updatedAt: time, completedAt, collectedAt: completedAt && raw.collectedAt ? raw.collectedAt : null }
}
