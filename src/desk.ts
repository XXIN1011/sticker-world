import { hitPixel, type Art } from './pixels'
import { hintArea, liftItem, paintPlaced, placementOutline, restItem, sheetItem, within, type Drawing, type Lift } from './painter'
import { Painter } from './stage'
import { followTweezers, type TweezerPose } from './tweezers'
import {
  add, clamp, contains, covering, distance, fit, forward, heldTop, inverse,
  midpoint, mix, point, snap, withinSnap, type Action, type Camera, type Piece, type Point, type Progress, type Rect, type Transform,
} from './scene'

type Rest = { piece: Piece; at: Point }
type Hit = Drawing & { origin: 'sheet' | 'board' | 'rest'; grip: Point; gap: number }
type Guide = 'aim' | 'aligned'
type Gesture =
  | { kind: 'hold'; hit: Hit; start: Point; last: Point; touch: boolean; neutral: number; pose: TweezerPose; lift?: Lift; direction?: Point; guide?: Guide }
  | { kind: 'pan'; start: Point; center: Point }
  | { kind: 'pinch'; focus: Point; length: number; scale: number }
type Settlement = { entry: Lift; start: number }
export type BoardNotice = { title: string; detail: string; edge?: 'top' | 'bottom' }
const adjustmentNotice: BoardNotice = { title: '位置还没对上', detail: '贴纸已暂放，拖向虚线轮廓再试。' }
type Hooks = {
  progress: () => Progress
  act: (action: Action) => void
  tell: (message: string, notice?: BoardNotice) => void
  change: () => void
  rememberCamera: (camera: Camera) => void
}

const emptyRect = { x: 0, y: 0, width: 1, height: 1 }
const sameRect = (a: Rect, b: Rect) => Math.abs(a.x - b.x) < .1 && Math.abs(a.y - b.y) < .1 &&
  Math.abs(a.width - b.width) < .1 && Math.abs(a.height - b.height) < .1

// In detail view, use the same artwork and grip coordinates as the full sheet.
// Maximize the smallest cell over both portrait and landscape viewports.
function arrangeSection(items: Piece[], rect: Rect): Drawing[] {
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

export class Desk {
  private boardRect = emptyRect
  private sheetRect = emptyRect
  private board: Transform = { x: 0, y: 0, scale: 1 }
  private sheet: Transform = this.board
  private home: Transform = this.board
  private sheetItems: Drawing[] = []
  private study: Point
  private center: Point
  private zoom = 1
  private region?: string
  private rest?: Rest
  private gesture?: Gesture
  private pointers = new Map<number, Point>()
  private primary?: number
  private painter: Painter
  private observer: ResizeObserver
  private api = new AbortController()
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private hinted?: { id: string; where: 'sheet' | 'board' }
  private hintTimer = 0
  private settling?: Settlement
  private frame = 0
  private placed = new Set<string>()

  constructor(private shell: HTMLElement, private boardWindow: HTMLElement, private sheetWindow: HTMLElement,
    layer: HTMLDivElement, private art: Art, private hooks: Hooks) {
    this.study = { x: art.scene.width / 2, y: art.scene.height / 2 }
    const camera = hooks.progress().camera
    this.center = camera ? { x: camera.x, y: camera.y } : this.study
    this.zoom = camera?.scale ?? 1
    this.region = camera?.region
    this.painter = new Painter(layer, [this.paintBase, this.paintBoard, this.paintSheet, this.paintActive])
    const signal = this.api.signal
    shell.addEventListener('pointerdown', this.down, { signal })
    shell.addEventListener('pointermove', this.move, { signal })
    shell.addEventListener('pointerup', this.up, { signal })
    shell.addEventListener('pointercancel', this.cancel, { signal })
    shell.addEventListener('lostpointercapture', this.cancel, { signal })
    shell.addEventListener('dragstart', event => event.preventDefault(), { signal })
    shell.addEventListener('contextmenu', event => event.preventDefault(), { signal })
    window.addEventListener('blur', this.interrupt, { signal })
    window.addEventListener('pagehide', this.interrupt, { signal })
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.interrupt() }, { signal })
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(shell)
    this.observer.observe(boardWindow)
    this.observer.observe(sheetWindow)
    this.sync()
  }

  get magnification() { return this.zoom }
  get loose() { return this.rest?.piece }
  get area() { return this.region ?? '' }
  get camera(): Camera { return { ...this.center, scale: this.zoom, region: this.region } }

  private rect(element: HTMLElement, origin: DOMRect): Rect {
    const rect = element.getBoundingClientRect()
    return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height }
  }

  private resize = () => this.reflow(true)

  private reflow(fromObserver = false) {
    const { scene } = this.art
    const shell = this.shell.getBoundingClientRect()
    if (!shell.width || !shell.height) return
    const boardRect = this.rect(this.boardWindow, shell)
    const sheetRect = this.rect(this.sheetWindow, shell)
    if (!boardRect.width || !boardRect.height || !sheetRect.width || !sheetRect.height) return
    if (fromObserver) {
      if (sameRect(boardRect, this.boardRect) && sameRect(sheetRect, this.sheetRect)) return
      this.interrupt()
    }
    this.boardRect = boardRect
    this.sheetRect = sheetRect
    this.home = fit(this.boardRect, scene.width, scene.height)
    const page = scene.pages[this.hooks.progress().page]
    this.sheet = fit(this.sheetRect, page.width, page.height)
    const { section, page: index } = this.hooks.progress()
    const items = scene.pieces.filter(piece => piece.page === index && (!section || piece.region === section))
    this.sheetItems = section ? arrangeSection(items, this.sheetRect) : items.map(piece => {
      const [x, y, ratio] = piece.sheet
      const scale = ratio * this.sheet.scale
      const center = forward({ x, y }, this.sheet)
      return { piece, scale, top: { x: center.x - piece.width * scale / 2, y: center.y - piece.height * scale / 2 } }
    })
    this.positionCamera()
    this.painter.size(Math.round(shell.width), Math.round(shell.height))
    this.painter.redraw(true)
  }

  private positionCamera() {
    const { scene } = this.art
    if (this.zoom === 1) {
      this.center = this.study
      this.board = this.home
      return
    }
    const { x, y, width, height } = this.boardRect
    const scale = this.home.scale * this.zoom
    const margin = scene.regions && !scene.groupedSheets ? .34 : .5
    const marginX = Math.min(scene.width / 2, width * margin / scale)
    const marginY = Math.min(scene.height / 2, height * margin / scale)
    this.center = {
      x: clamp(Number.isFinite(this.center.x) ? this.center.x : this.study.x, marginX, scene.width - marginX),
      y: clamp(Number.isFinite(this.center.y) ? this.center.y : this.study.y, marginY, scene.height - marginY),
    }
    this.board = { x: x + width / 2 - this.center.x * scale, y: y + height / 2 - this.center.y * scale, scale }
  }

  changeZoom(direction: number) {
    this.interrupt()
    this.zoom = direction ? clamp(this.zoom * (direction > 0 ? 1.32 : 1 / 1.32), 1, this.art.scene.maxZoom) : 1
    if (this.zoom === 1) this.region = undefined
    this.updateCamera()
  }

  focusArea(id: string, remember = true) {
    this.interrupt()
    const region = this.art.scene.regions?.find(entry => entry.id === id)
    if (!region) return this.changeZoom(0)
    const { x, y, width, height } = region.bounds
    const { width: viewWidth, height: viewHeight } = this.boardRect
    this.center = { x: x + width / 2, y: y + height / 2 }
    this.zoom = clamp(Math.min(viewWidth / width, viewHeight / height) * .99 / this.home.scale, 1, this.art.scene.maxZoom)
    this.region = region.id
    this.updateCamera(remember)
  }

  private rememberCamera() {
    if (this.art.scene.regions) this.hooks.rememberCamera(this.camera)
  }

  private updateCamera(remember = true) {
    this.positionCamera()
    this.painter.moveCamera()
    if (remember) this.rememberCamera()
    this.hooks.change()
  }

  sync() {
    this.placed = new Set(this.hooks.progress().placed)
    this.reflow()
    this.hooks.change()
  }

  returnPiece() {
    this.interrupt()
    if (!this.rest) return
    const name = this.rest.piece.name
    this.rest = undefined
    this.clearHint()
    this.hooks.tell(`${name}已放回贴纸页。`)
    this.hooks.change()
    this.painter.redraw(true)
  }

  beforeDialog() { this.interrupt() }

  hint() {
    this.clearHint()
    const hand = this.gesture?.kind === 'hold' && this.gesture.lift ? this.gesture.hit.piece : this.rest?.piece
    if (hand) {
      this.hinted = { id: hand.id, where: 'board' }
      const target = add(point(hand.target), point(hand.anchor))
      if (!contains(this.boardRect, forward(target, this.board))) {
        this.center = target
        this.positionCamera()
      }
      this.hooks.tell(`试试把${hand.name}移到虚线圈附近。`)
    } else {
      const currentPage = this.hooks.progress().page
      const ready = this.art.scene.pieces.filter(piece => !this.placed.has(piece.id) && piece.requires.every(id => this.placed.has(id)))
      const here = ready.find(piece => this.sheetItems.some(entry => entry.piece === piece))
      if (!here && this.hooks.progress().section && ready.some(p => p.page === currentPage)) {
        this.hooks.tell('这一区暂时没有可贴的零件，切换分区或返回整页看看。')
        return
      }
      if (!here) {
        this.hooks.tell(ready[0] ? `翻到第 ${ready[0].page + 1} 页，有一片可以贴的零件。` : '这套贴纸已经贴好了。')
        return
      }
      this.hinted = { id: here.id, where: 'sheet' }
      this.hooks.tell(`可以先试试${here.name}。`)
    }
    this.painter.redraw(true)
    this.hintTimer = window.setTimeout(() => { this.clearHint(); this.painter.redraw(true) }, 4600)
  }

  private clearHint() {
    this.hinted = undefined
    window.clearTimeout(this.hintTimer)
  }

  private paintBase = (g: CanvasRenderingContext2D) => {
    const { scene } = this.art
    within(g, this.boardRect, ctx => ctx.drawImage(this.art.base, this.board.x, this.board.y, scene.width * this.board.scale, scene.height * this.board.scale))
  }

  private lifted() {
    const action = this.gesture
    return action?.kind === 'hold' && action.lift ? action.hit : undefined
  }

  private paintBoard = (g: CanvasRenderingContext2D) => {
    const inHand = this.lifted()
    const skip = this.settling?.entry.piece.id ?? (inHand?.origin === 'board' ? inHand.piece.id : undefined)
    within(g, this.boardRect, ctx => paintPlaced(ctx, this.art, this.placed, this.board, skip, this.boardRect))
  }

  private paintSheet = (g: CanvasRenderingContext2D) => {
    const inHand = this.lifted()
    within(g, this.sheetRect, ctx => {
      const { page, section } = this.hooks.progress()
      const backing = this.art.papers.get(page)
      if (backing && !section) {
        const spec = this.art.scene.pages[page]
        ctx.drawImage(backing, this.sheet.x, this.sheet.y, spec.width * this.sheet.scale, spec.height * this.sheet.scale)
      }
      for (const entry of this.sheetItems) {
        const id = entry.piece.id
        const removed = this.placed.has(id) || this.rest?.piece.id === id || inHand?.piece.id === id
        sheetItem(ctx, this.art.stickers.get(id)!, entry, removed, this.hinted?.where === 'sheet' && this.hinted.id === id)
      }
    })
  }

  private paintActive = (g: CanvasRenderingContext2D) => {
    const hint = this.hinted
    const motion = this.gesture?.kind === 'hold' ? this.gesture : undefined
    const hold = motion?.lift
    const guide = hold ? (motion.guide ? hold.piece : undefined) : this.rest?.piece
    if (!guide && hint?.where === 'board') {
      const item = this.art.scene.byId.get(hint.id)!
      within(g, this.boardRect, ctx => hintArea(ctx, forward(add(point(item.target), point(item.anchor)), this.board), this.board.scale))
    }
    if (this.rest && (!hold || this.rest.piece.id !== hold.piece.id)) {
      const { piece, at } = this.rest
      within(g, this.boardRect, ctx => restItem(ctx, this.art.stickers.get(piece.id)!, { piece, top: forward(at, this.board), scale: this.board.scale }))
    }
    if (hold) liftItem(g, this.art.stickers.get(hold.piece.id)!, hold, this.reduced.matches)
    if (guide) {
      const art = this.art.stickers.get(guide.id)!
      const target = { piece: guide, top: forward(point(guide.target), this.board), scale: this.board.scale }
      within(g, this.boardRect, ctx => placementOutline(ctx, art, target, motion?.guide === 'aligned'))
    }
    const settlement = this.settling
    if (settlement) {
      const t = clamp((performance.now() - settlement.start) / 145, 0, 1)
      const ease = 1 - (1 - t) ** 3
      const entry = settlement.entry
      const target = forward(point(entry.piece.target), this.board)
      const top = { x: mix(entry.top.x, target.x, ease), y: mix(entry.top.y, target.y, ease) }
      within(g, this.boardRect, ctx => liftItem(ctx, this.art.stickers.get(entry.piece.id)!, { ...entry, top }, false, Math.max(.001, ease)))
    }
  }

  private local(event: PointerEvent): Point {
    const shell = this.shell.getBoundingClientRect()
    return { x: event.clientX - shell.left, y: event.clientY - shell.top }
  }

  private boardContains(p: Point) {
    const { scene } = this.art
    return contains(this.boardRect, p) && contains({ x: 0, y: 0, width: scene.width, height: scene.height }, inverse(p, this.board))
  }

  private select(p: Point, touch: boolean): Hit | undefined {
    const board = this.boardContains(p)
    const sheet = !board && contains(this.sheetRect, p)
    if (!board && !sheet) return
    const boardItems = board ? this.art.scene.layers.filter(piece => this.placed.has(piece.id)).reverse().map(piece => ({
      piece, top: forward(point(piece.target), this.board), scale: this.board.scale,
    })) : []
    const entries = sheet ? [...this.sheetItems].reverse().filter(item => !this.placed.has(item.piece.id)) : boardItems
    const rest = this.rest
    const candidates = entries.map(entry => ({ ...entry, origin: sheet ? 'sheet' as const : 'board' as const }))
    const restEntry = board && rest ? [{ piece: rest.piece, top: forward(rest.at, this.board), scale: this.board.scale, origin: 'rest' as const }] : []
    let best: Hit | undefined
    for (const entry of [...restEntry, ...candidates]) {
      let cssRadius = entry.piece.tolerance ?? (entry.piece.width < 75 ? 4 : 2.5)
      if (!touch) cssRadius = Math.min(2.2, cssRadius)
      const pInSticker = inverse(p, { ...entry.top, scale: entry.scale })
      const hit = hitPixel(this.art.stickers.get(entry.piece.id)!, pInSticker, cssRadius / entry.scale)
      if (!hit) continue
      const candidate = { ...entry, gap: hit.distance * entry.scale, grip: hit.grip }
      if (candidate.gap === 0) return candidate
      if (!best || candidate.gap < best.gap) best = candidate
    }
    return best
  }

  private down = (event: PointerEvent) => {
    if (event.button !== 0 || (event.target as Element).closest('button, a, input, select, label')) return
    event.preventDefault()
    const p = this.local(event)
    if (!contains(this.boardRect, p) && !contains(this.sheetRect, p)) return
    this.pointers.set(event.pointerId, p)
    this.shell.setPointerCapture(event.pointerId)
    if (this.pointers.size > 1) {
      if (this.lifted()) this.hooks.tell('已回到刚才的位置。')
      this.gesture = undefined
      this.primary = undefined
      this.shell.classList.remove('holding')
      const points = [...this.pointers.values()]
      if (points.length === 2 && points.every(p => this.boardContains(p))) {
        this.gesture = { kind: 'pinch', focus: inverse(midpoint(points[0], points[1]), this.board),
          length: Math.max(1, distance(points[0], points[1])), scale: this.zoom }
      }
      this.hooks.change()
      this.painter.redraw(true)
      return
    }
    this.finishSettlement()
    this.primary = event.pointerId
    const touch = event.pointerType === 'touch'
    const hit = this.select(p, touch)
    if (hit) {
      if (this.rest && hit.origin !== 'rest') {
        this.hooks.tell('先调整暂放的贴纸，或点「放回贴纸页」。', {
          title: '有一片贴纸还没贴好', detail: '先对准虚线轮廓，或选择放回贴纸页。',
        })
        return
      }
      const blocker = hit.origin === 'board' ? covering(this.art.scene, hit.piece, this.placed) : undefined
      if (blocker) {
        this.hooks.tell(`先揭下${blocker.name}。`, {
          title: `先揭下${blocker.name}`, detail: `揭下后就能移动${hit.piece.name}。`,
        })
        return
      }
      const neutral = touch ? (p.x < this.boardRect.x + this.boardRect.width / 2 ? -.49 : .49) : -.46
      this.gesture = { kind: 'hold', hit, start: p, last: p, touch, neutral, pose: { angle: neutral, shift: 0 } }
    } else if (contains(this.boardRect, p) && this.zoom > 1) {
      this.gesture = { kind: 'pan', start: p, center: this.center }
    }
  }

  private move = (event: PointerEvent) => {
    if (!this.pointers.has(event.pointerId)) return
    const p = this.local(event)
    this.pointers.set(event.pointerId, p)
    const motion = this.gesture
    if (!motion) return
    if (motion.kind === 'pinch') {
      const [first, second] = [...this.pointers.values()]
      this.zoom = clamp(motion.scale * distance(first, second) / motion.length, 1, this.art.scene.maxZoom)
      if (this.zoom === 1) this.region = undefined
      const mid = midpoint(first, second)
      const { x, y, width, height } = this.boardRect
      const scale = this.home.scale * this.zoom
      this.center = { x: motion.focus.x - (mid.x - x - width / 2) / scale, y: motion.focus.y - (mid.y - y - height / 2) / scale }
      this.positionCamera()
      this.hooks.change()
      this.painter.moveCamera()
      return
    }
    if (this.primary !== event.pointerId) return
    if (motion.kind === 'pan') {
      this.center = { x: motion.center.x + (motion.start.x - p.x) / this.board.scale, y: motion.center.y + (motion.start.y - p.y) / this.board.scale }
      this.positionCamera()
      this.painter.moveCamera()
      return
    }
    this.drag(motion, p)
  }

  private drag(motion: Extract<Gesture, { kind: 'hold' }>, p: Point, announce = true) {
    const length = distance(motion.start, p)
    if (!motion.lift && length < (motion.touch ? 5 : 3)) return
    const started = !motion.lift
    const { hit } = motion
    if (!motion.direction) motion.direction = { x: (p.x - motion.start.x) / length, y: (p.y - motion.start.y) / length }
    const { x, y, width, height } = this.boardRect
    const outside = Math.hypot(Math.max(x - p.x, 0, p.x - x - width), Math.max(y - p.y, 0, p.y - y - height))
    const entering = 1 - clamp(outside / 74, 0, 1)
    const eased = entering * entering * (3 - 2 * entering)
    const sheetScale = hit.origin === 'sheet' ? hit.scale : hit.piece.sheet[2] * this.sheet.scale
    const scale = mix(sheetScale, this.board.scale, eased)
    const carried = Math.max(length, distance(motion.start, motion.last))
    const peel = Math.max(motion.lift?.peel ?? 0, clamp(carried / 44, 0, 1))
    motion.pose = followTweezers(motion.pose, { x: p.x - motion.last.x, y: p.y - motion.last.y },
      motion.neutral, motion.touch, this.reduced.matches)
    const liftDistance = clamp(peel * 1.5, 0, 1)
    const tip = {
      x: p.x + motion.pose.shift * liftDistance * (this.art.scene.regions ? 1 - eased : 1),
      y: p.y - (motion.touch ? 29 * liftDistance : 0),
    }
    motion.last = p
    motion.lift = { piece: hit.piece, top: heldTop(tip, hit.grip, scale), scale, tip, peel: hit.origin === 'sheet' ? peel : 1,
      direction: motion.direction, touch: motion.touch, angle: motion.pose.angle }
    const at = this.dropPoint(hit, motion.lift, p)
    const guide = at ? (withinSnap(hit.piece, at, this.board, motion.touch) ? 'aligned' : 'aim') : undefined
    if (announce && (started || guide !== motion.guide)) {
      this.hooks.tell(guide === 'aligned' ? '已对准，松手确认。' :
        guide === 'aim' ? '沿着虚线轮廓对准贴纸。' : `拿起了${hit.piece.name}。`)
    }
    motion.guide = guide
    if (started) this.shell.classList.add('holding')
    this.painter.redraw(started)
  }

  private up = (event: PointerEvent) => {
    if (!this.pointers.delete(event.pointerId)) return
    const motion = this.gesture
    if (motion?.kind === 'pinch' || motion?.kind === 'pan' && this.primary === event.pointerId) {
      this.gesture = undefined
      this.rememberCamera()
    }
    if (this.primary !== event.pointerId) return
    this.primary = undefined
    const p = this.local(event)
    if (motion?.kind === 'hold' && motion.lift) this.drag(motion, p, false)
    this.gesture = undefined
    this.shell.classList.remove('holding')
    if (motion?.kind === 'hold' && motion.lift) this.drop(motion.hit, motion.lift, p)
    this.painter.redraw(true)
  }

  private dropPoint(hit: Hit, lift: Lift, release: Point) {
    const inHeldArea = this.boardContains(release) || (lift.touch && !contains(this.sheetRect, release))
    if (inHeldArea && this.boardContains(lift.tip)) return inverse(heldTop(lift.tip, hit.grip, this.board.scale), this.board)
  }

  private drop(hit: Hit, lift: Lift, release: Point) {
    const { piece } = hit
    this.clearHint()
    const at = this.dropPoint(hit, lift, release)
    if (at) {
      const attempt = snap(piece, at, this.board, lift.touch, this.placed)
      if (attempt.kind === 'place') {
        this.rest = undefined
        if (hit.origin !== 'board') {
          if (!this.reduced.matches) this.settle(lift)
          this.hooks.act({ kind: 'place', id: piece.id })
        }
        this.hooks.tell(`${piece.name}贴好了。`)
      } else {
        this.rest = { piece, at }
        if (hit.origin === 'board') this.hooks.act({ kind: 'remove', id: piece.id })
        const edge = lift.tip.y > this.boardRect.y + this.boardRect.height / 2 ? 'top' : 'bottom'
        if (attempt.kind === 'blocked') {
          const prerequisite = this.art.scene.byId.get(attempt.prerequisite)!.name
          this.hooks.tell(`先贴${prerequisite}。这片可以先放回。`, {
            title: `先贴${prerequisite}`, detail: `把这片放回后先贴${prerequisite}。`, edge,
          })
        } else this.hooks.tell(`${piece.name}已暂放，拖向虚线轮廓即可调整。`, { ...adjustmentNotice, edge })
      }
    } else if (contains(this.sheetRect, release)) {
      this.rest = undefined
      if (hit.origin === 'board') this.hooks.act({ kind: 'remove', id: piece.id })
      this.hooks.tell(`${piece.name}已放回贴纸页。`)
    } else {
      this.hooks.tell('已回到刚才的位置。', { title: '贴纸没有落在底卡上', detail: '已回到拖动前的位置。' })
    }
    this.hooks.change()
  }

  private settle(lift: Lift) {
    this.settling = { entry: lift, start: performance.now() }
    const tick = () => {
      if (!this.settling) return
      if (performance.now() - this.settling.start >= 145) {
        this.finishSettlement()
        this.painter.redraw(true)
        return
      }
      this.painter.redraw(false)
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  private finishSettlement() {
    this.settling = undefined
    cancelAnimationFrame(this.frame)
  }

  private cancel = (event: PointerEvent) => {
    if (this.pointers.has(event.pointerId)) this.interrupt()
  }

  interrupt = () => {
    const hadLift = this.lifted()
    if (this.gesture?.kind === 'pan' || this.gesture?.kind === 'pinch') this.rememberCamera()
    this.gesture = undefined
    this.primary = undefined
    const ids = [...this.pointers.keys()]
    this.pointers.clear()
    for (const id of ids) if (this.shell.hasPointerCapture(id)) this.shell.releasePointerCapture(id)
    this.shell.classList.remove('holding')
    if (hadLift) this.hooks.tell('已回到刚才的位置。')
    this.painter.redraw(true)
  }

  destroy() {
    this.interrupt()
    this.api.abort()
    this.observer.disconnect()
    this.clearHint()
    this.finishSettlement()
    this.painter.destroy()
  }
}
