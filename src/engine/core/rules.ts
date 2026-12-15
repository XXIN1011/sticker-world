export type Point = { x: number; y: number }
export type Rect = Point & { width: number; height: number }
export type Transform = Point & { scale: number }
export type Camera = Transform & { region?: string }
type Region = { id: string; label: string; bounds: Rect }
export type Piece = {
  id: string; name: string; image: string; width: number; height: number
  target: number[]; anchor: number[]; layer: number; requires: string[]
  page: number; sheet: number[]; pick: number[]; density?: number; tolerance?: number; snapLimit?: number; region?: string
}
export type SceneData = {
  id: string; version: number; name: string; width: number; height: number
  boardScale?: number
  pages: { id: string; label: string; width: number; height: number; region?: string; paper?: string }[]
  pieces: Piece[]
  regions?: Region[]
}
export type Scene = SceneData & {
  layers: Piece[]; byId: Map<string, Piece>; maxZoom: number; groupedSheets: boolean
}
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

export function covering(scene: Scene, piece: Piece, placed: ReadonlySet<string>) {
  return scene.layers.findLast(candidate => placed.has(candidate.id) && candidate.requires.includes(piece.id))
}

export type Action = { id: string; kind: 'place' | 'remove' }
export type Completion = { completedAt: number; collectedAt: number | null }
export type Step = Action & { before?: Completion }
export const historyLimit = 1024
export type Progress = {
  placed: string[]; basePlaced?: string[]; history: Step[]; page: number; completedAt: number | null
  collectedAt: number | null; updatedAt: number; camera?: Camera; section?: string; sectionPart?: number; fullSheet?: boolean
}
export const fresh = (): Progress => ({ placed: [], history: [], page: 0, completedAt: null, collectedAt: null, updatedAt: 0 })

function apply(scene: Scene, placed: Set<string>, action: Action) {
  const piece = scene.byId.get(action?.id)
  if (!piece) return false
  if (action.kind === 'place') {
    if (placed.has(piece.id) || piece.requires.some(id => !placed.has(id))) return false
    placed.add(piece.id)
  } else if (action.kind === 'remove') {
    if (!placed.has(piece.id) || covering(scene, piece, placed)) return false
    placed.delete(piece.id)
  } else return false
  return true
}

function reverse(action: Action): Action {
  return { id: action.id, kind: action.kind === 'place' ? 'remove' : 'place' }
}

// Move old steps into the checkpoint without dropping their placements.
function bounded(base: string[] | undefined, history: Step[]) {
  if (history.length > historyLimit) {
    const placed = new Set(base)
    for (const step of history.slice(0, -historyLimit)) {
      if (step.kind === 'place') placed.add(step.id)
      else placed.delete(step.id)
    }
    base = [...placed]
    history = history.slice(-historyLimit)
  }
  return { ...(base?.length && { basePlaced: base }), history }
}

export function commit(scene: Scene, state: Progress, action: Action, now = Date.now()): Progress {
  const placed = new Set(state.placed)
  if (!apply(scene, placed, action)) return state
  const step: Step = { id: action.id, kind: action.kind }
  if (action.kind === 'remove' && state.completedAt) {
    step.before = { completedAt: state.completedAt, collectedAt: state.collectedAt }
  }
  const base = state.history.length ? state.basePlaced : state.placed
  const next = { ...state }
  delete next.basePlaced
  return { ...next, ...bounded(base, [...state.history, step]), placed: [...placed], updatedAt: now,
    completedAt: placed.size === scene.pieces.length ? now : null, collectedAt: null }
}

export function undo(scene: Scene, state: Progress, now = Date.now()): Progress {
  const last = state.history.at(-1)
  const placed = new Set(state.placed)
  if (!last || !apply(scene, placed, reverse(last))) return state
  const done = placed.size === scene.pieces.length
  return { ...state, placed: [...placed], history: state.history.slice(0, -1), updatedAt: now,
    completedAt: done ? last.before?.completedAt ?? now : null,
    collectedAt: done ? last.before?.collectedAt ?? null : null }
}

export function isTime(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000
}

function validPlacement(scene: Scene, placed: Set<string>) {
  return [...placed].every(id => scene.byId.get(id)?.requires.every(parent => placed.has(parent)))
}

// Older saves may contain only a snapshot or a suffix after migration. Derive
// the missing checkpoint by reversing the suffix, then replay it to verify.
function replay(scene: Scene, raw: Partial<Progress>, final: Set<string>) {
  const steps = raw.history ?? []
  if (!Array.isArray(steps) || (raw.basePlaced !== undefined && !Array.isArray(raw.basePlaced))) return
  const base = new Set(raw.basePlaced ?? final)
  if (raw.basePlaced === undefined) {
    for (let i = steps.length - 1; i >= 0; --i) {
      const step = steps[i]
      if (!step || !apply(scene, base, reverse(step))) return
    }
  }
  if (!validPlacement(scene, base) || (raw.basePlaced && base.size !== raw.basePlaced.length)) return
  const placed = new Set(base)
  const history: Step[] = []
  for (const step of steps) {
    const entry: Step = { id: step?.id, kind: step?.kind }
    if (step?.before !== undefined) {
      const before = step.before
      if (entry.kind !== 'remove' || placed.size !== scene.pieces.length || !isTime(before?.completedAt) ||
          (before.collectedAt !== null && !isTime(before.collectedAt))) return
      entry.before = { completedAt: before.completedAt, collectedAt: before.collectedAt }
    }
    if (!apply(scene, placed, entry)) return
    history.push(entry)
  }
  if (placed.size !== final.size || [...placed].some(id => !final.has(id))) return
  return bounded([...base], history)
}

export function restore(scene: Scene, raw: Partial<Progress> | undefined, strict = false): Progress {
  if (!raw) return fresh()
  const valid = new Set((Array.isArray(raw.placed) ? raw.placed : []).filter(id => scene.byId.has(id)))
  while (!validPlacement(scene, valid)) {
    for (const id of valid) if (scene.byId.get(id)!.requires.some(parent => !valid.has(parent))) valid.delete(id)
  }
  const log = valid.size === raw.placed?.length ? replay(scene, raw, valid) : undefined
  if (strict && !log) throw new Error('贴纸或撤销记录与套装不匹配')
  const rebuilt = { placed: [...valid], ...(log ?? bounded([...valid], [])) }
  const time = isTime(raw.updatedAt) ? raw.updatedAt : 0
  const completedAt = valid.size === scene.pieces.length ? (isTime(raw.completedAt) ? raw.completedAt : time || 1) : null
  const camera = raw.camera
  const view = scene.regions && camera && [camera.x, camera.y, camera.scale].every(Number.isFinite) ? {
    x: clamp(camera.x, 0, scene.width), y: clamp(camera.y, 0, scene.height),
    scale: clamp(camera.scale, 1, scene.maxZoom),
    region: scene.regions.find(region => region.id === camera.region)?.id,
  } : undefined
  return { ...rebuilt, page: Number.isInteger(raw.page) ? clamp(raw.page!, 0, scene.pages.length - 1) : 0,
    updatedAt: time, completedAt, collectedAt: completedAt && isTime(raw.collectedAt) ? raw.collectedAt : null,
    ...(view && { camera: view }),
    ...(scene.groupedSheets && raw.fullSheet === true && !raw.section && {fullSheet: true}),
    ...(scene.groupedSheets && raw.section && scene.pieces.some(p => p.page === raw.page && p.region === raw.section)
      ? { section: raw.section, ...(Number.isSafeInteger(raw.sectionPart) && raw.sectionPart! > 0 && {sectionPart: raw.sectionPart}) } : {}) }
}
