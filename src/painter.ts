import Konva from 'konva/lib/Core'
import { type Art, type StickerArt } from './pixels'
import { layers, scene, point, type Piece, type Point, type Rect, type Transform } from './scene'

export type Draw = (g: CanvasRenderingContext2D) => void
export type Drawing = { piece: Piece; top: Point; scale: number }
export type Lift = Drawing & { tip: Point; direction: Point; peel: number; touch: boolean }

function box(g: CanvasRenderingContext2D, rect: Rect) {
  g.beginPath()
  g.rect(rect.x, rect.y, rect.width, rect.height)
}

export function within(g: CanvasRenderingContext2D, rect: Rect, draw: Draw) {
  g.save()
  box(g, rect)
  g.clip()
  draw(g)
  g.restore()
}

function image(g: CanvasRenderingContext2D, source: CanvasImageSource, subject: Drawing) {
  g.drawImage(source, subject.top.x, subject.top.y, subject.piece.width * subject.scale, subject.piece.height * subject.scale)
}

export function paintScene(g: CanvasRenderingContext2D, art: Art, placed: ReadonlySet<string>, transform: Transform = { x: 0, y: 0, scale: 1 }, skip?: string) {
  g.save()
  g.translate(transform.x, transform.y)
  g.scale(transform.scale, transform.scale)
  g.drawImage(art.base, 0, 0, scene.width, scene.height)
  paintPlaced(g, art, placed, { x: 0, y: 0, scale: 1 }, skip)
  g.restore()
}

export function paintPlaced(g: CanvasRenderingContext2D, art: Art, placed: ReadonlySet<string>, transform: Transform, skip?: string) {
  g.save()
  g.translate(transform.x, transform.y)
  g.scale(transform.scale, transform.scale)
  for (const piece of layers) {
    if (placed.has(piece.id) && piece.id !== skip) image(g, art.stickers.get(piece.id)!.image, { piece, top: point(piece.target), scale: 1 })
  }
  g.restore()
}

function halo(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save()
  g.beginPath()
  g.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2)
  g.fillStyle = 'rgba(255,220,124,.27)'
  g.fill()
  g.setLineDash([5, 5])
  g.lineWidth = 4
  g.strokeStyle = 'rgba(64,60,40,.65)'
  g.stroke()
  g.lineWidth = 2
  g.strokeStyle = '#fff0b1'
  g.stroke()
  g.restore()
}

function shadow(g: CanvasRenderingContext2D, matte: HTMLCanvasElement, subject: Drawing, amount: number) {
  g.save()
  g.shadowColor = `rgba(54,36,24,${.26 * amount})`
  g.shadowBlur = 12 * amount
  g.shadowOffsetY = 7 * amount
  g.shadowOffsetX = 2 * amount
  image(g, matte, subject)
  g.restore()
}

function tweezers(g: CanvasRenderingContext2D, tip: Point, touch: boolean) {
  g.save()
  g.translate(tip.x, tip.y)
  g.rotate(touch ? .49 : -.56)
  const shape = new Path2D('M0 0 L-2 21 L-4.3 49 Q-5 58 0 60 Q4 58 4 49 L2.4 15 Z M0 4 L1.6 22 L1.2 45 L-.8 45 Z')
  const metal = g.createLinearGradient(-5, 0, 5, 0)
  metal.addColorStop(0, '#827663')
  metal.addColorStop(.42, '#e1d6af')
  metal.addColorStop(.7, '#faf3db')
  metal.addColorStop(1, '#a89570')
  g.fillStyle = metal
  g.strokeStyle = '#655441'
  g.lineWidth = .8
  g.shadowColor = 'rgba(46,33,22,.28)'
  g.shadowOffsetX = 1.2
  g.shadowOffsetY = 2
  g.shadowBlur = 3
  g.fill(shape, 'evenodd')
  g.shadowColor = 'transparent'
  g.stroke(shape)
  g.restore()
}

function curl(g: CanvasRenderingContext2D, art: StickerArt, subject: Lift) {
  const { x: dx, y: dy } = subject.direction
  const w = subject.piece.width * subject.scale, h = subject.piece.height * subject.scale
  const center = { x: w / 2, y: h / 2 }
  const extent = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
  const edge = extent * (1 - subject.peel * 1.32)
  const strip = Math.max(4, Math.min(16, extent * .6))
  const mid = { x: center.x + edge * dx, y: center.y + edge * dy }
  const tangent = { x: -dy, y: dx }
  const sweep = Math.hypot(w, h)
  const fold = .64 * Math.sin(Math.PI * subject.peel)
  g.save()
  g.translate(subject.top.x, subject.top.y)
  g.beginPath()
  g.moveTo(mid.x + tangent.x * sweep, mid.y + tangent.y * sweep)
  g.lineTo(mid.x - tangent.x * sweep, mid.y - tangent.y * sweep)
  g.lineTo(mid.x - tangent.x * sweep + dx * strip * 2, mid.y - tangent.y * sweep + dy * strip * 2)
  g.lineTo(mid.x + tangent.x * sweep + dx * strip * 2, mid.y + tangent.y * sweep + dy * strip * 2)
  g.closePath()
  g.clip()
  g.translate(dx * strip * fold, dy * strip * fold)
  g.globalAlpha = Math.min(1, (1 - subject.peel) * 3)
  g.drawImage(art.matte, 0, 0, w, h)
  g.globalCompositeOperation = 'source-atop'
  const sheen = g.createLinearGradient(mid.x, mid.y, mid.x + dx * strip * 1.7, mid.y + dy * strip * 1.7)
  sheen.addColorStop(0, 'rgba(100,66,32,.45)')
  sheen.addColorStop(.42, 'rgba(255,252,226,.88)')
  sheen.addColorStop(1, 'rgba(160,119,77,.05)')
  g.fillStyle = sheen
  // The active layer is transparent outside the sticker, but it can also hold hint and rest marks.
  g.fillRect(0, 0, w, h)
  g.restore()
}

export class Painter {
  private stage: Konva.Stage
  private planes: Konva.Layer[]

  constructor(host: HTMLDivElement, draw: [Draw, Draw, Draw]) {
    this.stage = new Konva.Stage({ container: host, width: 1, height: 1, listening: false })
    this.planes = draw.map(fn => {
      const layer = new Konva.Layer({ listening: false })
      layer.add(new Konva.Shape({ listening: false, sceneFunc: context => fn(context._context) }))
      this.stage.add(layer)
      return layer
    })
  }

  size(width: number, height: number) {
    this.stage.size({ width, height })
  }

  redraw(all: boolean) {
    if (all) {
      this.planes[0].batchDraw()
      this.planes[1].batchDraw()
    }
    this.planes[2].batchDraw()
  }

  destroy() {
    this.stage.destroy()
  }
}

export function sheetItem(g: CanvasRenderingContext2D, art: StickerArt, entry: Drawing, removed: boolean, hinted: boolean) {
  const { top, scale, piece } = entry
  if (hinted) halo(g, top.x + piece.width * scale / 2, top.y + piece.height * scale / 2, piece.width * scale + 20, piece.height * scale + 20)
  if (!removed) {
    g.save()
    g.shadowColor = '#906c4c4f'
    g.shadowOffsetY = 2
    g.shadowBlur = 2
    image(g, art.matte, entry)
    g.restore()
  }
  image(g, removed ? art.ghost : art.image, entry)
}

export function hintArea(g: CanvasRenderingContext2D, p: Point, scale: number) {
  halo(g, p.x, p.y, Math.max(56, scale * 105), Math.max(48, scale * 84))
}

export function placementOutline(g: CanvasRenderingContext2D, art: StickerArt, target: Drawing, aligned: boolean) {
  const { piece, top, scale } = target
  const pixelScale = piece.width * scale / art.width
  g.save()
  g.translate(top.x, top.y)
  g.scale(pixelScale, pixelScale)
  g.lineJoin = 'round'
  if (!aligned) g.setLineDash([5 / pixelScale, 3.5 / pixelScale])
  g.lineWidth = 3.4 / pixelScale
  g.strokeStyle = aligned ? '#315743' : '#695137'
  g.stroke(art.contour)
  g.lineWidth = 1.7 / pixelScale
  g.strokeStyle = aligned ? '#eaffcb' : '#fff1bf'
  g.stroke(art.contour)
  g.restore()
}

export function restItem(g: CanvasRenderingContext2D, art: StickerArt, entry: Drawing) {
  shadow(g, art.matte, entry, .48)
  image(g, art.image, entry)
}

export function liftItem(g: CanvasRenderingContext2D, art: StickerArt, entry: Lift, reduced: boolean, settling = 0) {
  shadow(g, art.matte, entry, (1 - settling) * (reduced ? .55 : 1))
  image(g, art.image, entry)
  if (!settling && entry.peel > 0 && entry.peel < .99 && !reduced) curl(g, art, entry)
  if (!settling) tweezers(g, entry.tip, entry.touch)
}
