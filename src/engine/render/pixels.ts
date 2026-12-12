import type { Piece, Point } from '../core/rules'
import { alphaContours } from './contours'
export type StickerArt = {
  atlas: HTMLImageElement
  x: number
  y: number
  density: number
  matte: HTMLCanvasElement
  ghost: HTMLCanvasElement
  contour: Path2D
  alpha: Uint8Array
  holes: Uint8Array
  width: number
  height: number
}

function canvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function stickerArt(atlas: HTMLImageElement, piece: Piece, [x, y]: number[]): StickerArt {
  const density = piece.density ?? 2
  const width = piece.width * density, height = piece.height * density
  let alpha: Uint8Array | undefined, holes: Uint8Array | undefined
  let matte: HTMLCanvasElement | undefined, ghost: HTMLCanvasElement | undefined
  let contour: Path2D | undefined
  return {
    atlas, x, y, density, width, height,
    get alpha() {
      if (!alpha) {
        const ctx = canvas(width, height).getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(atlas, x, y, width, height, 0, 0, width, height)
        const data = ctx.getImageData(0, 0, width, height).data
        alpha = new Uint8Array(width * height)
        for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3]
      }
      return alpha
    },
    get holes() { return holes ??= enclosedTransparency(this.alpha, width, height) },
    get contour() {
      if (!contour) {
        contour = new Path2D()
        for (const [start, ...edge] of alphaContours(this.alpha, width, height)) {
          contour.moveTo(start.x, start.y)
          for (const p of edge) contour.lineTo(p.x, p.y)
          contour.closePath()
        }
      }
      return contour
    },
    get matte() {
      if (!matte) {
        matte = canvas(width, height)
        const ctx = matte.getContext('2d')!
        ctx.drawImage(atlas, x, y, width, height, 0, 0, width, height)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = '#f4dfb6'
        ctx.fillRect(0, 0, width, height)
      }
      return matte
    },
    get ghost() { return ghost ??= stickerGhost(this.alpha, width, height) },
  }
}

function stickerGhost(alpha: Uint8Array, width: number, height: number) {
  const ghost = canvas(width, height)
  const g = ghost.getContext('2d')!
  const outline = g.createImageData(width, height)
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < 54) continue
    const edge = i % width < 2 || i % width >= width - 2 || i < width * 2 || i >= alpha.length - width * 2 ||
      alpha[i - 2] < 54 || alpha[i + 2] < 54 || alpha[i - width * 2] < 54 || alpha[i + width * 2] < 54
    const c = i * 4
    outline.data[c] = 152
    outline.data[c + 1] = 115
    outline.data[c + 2] = 82
    outline.data[c + 3] = edge ? 112 : 28
  }
  g.putImageData(outline, 0, 0)
  return ghost
}

function enclosedTransparency(alpha: Uint8Array, width: number, height: number) {
  const outside = new Uint8Array(alpha.length)
  const queue = new Int32Array(alpha.length)
  let head = 0, tail = 0
  function visit(i: number) {
    if (alpha[i] >= 70 || outside[i]) return
    outside[i] = 1
    queue[tail++] = i
  }
  for (let x = 0; x < width; x++) {
    visit(x)
    visit((height - 1) * width + x)
  }
  for (let y = 1; y < height - 1; y++) {
    visit(y * width)
    visit(y * width + width - 1)
  }
  while (head < tail) {
    const i = queue[head++]
    if (i % width) visit(i - 1)
    if (i % width < width - 1) visit(i + 1)
    if (i >= width) visit(i - width)
    if (i < alpha.length - width) visit(i + width)
  }
  return Uint8Array.from(alpha, (a, i) => Number(a < 70 && outside[i] === 0))
}

export function hitPixel(art: StickerArt, p: Point, radius: number) {
  const { density } = art
  const x = p.x * density, y = p.y * density
  if (x < -radius * density || y < -radius * density || x > art.width + radius * density || y > art.height + radius * density) return
  const alpha = art.alpha
  if (x >= 0 && y >= 0 && x < art.width && y < art.height) {
    const index = Math.floor(y) * art.width + Math.floor(x)
    if (alpha[index] >= 70) return { distance: 0, grip: p }
    if (art.holes[index]) return
  }
  if (radius <= 0) return
  let gap = radius * density + .001
  let grip: Point | undefined
  for (let py = Math.max(0, Math.floor(y - gap)); py <= Math.min(art.height - 1, Math.ceil(y + gap)); py++) {
    for (let px = Math.max(0, Math.floor(x - gap)); px <= Math.min(art.width - 1, Math.ceil(x + gap)); px++) {
      if (alpha[py * art.width + px] < 96) continue
      const d = Math.hypot(px + .5 - x, py + .5 - y)
      if (d >= gap) continue
      gap = d
      grip = { x: (px + .5) / density, y: (py + .5) / density }
    }
  }
  if (grip) return { distance: gap / density, grip }
}
