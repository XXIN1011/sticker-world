import packed from './bakery/atlases.json'
import { asset, byId, scene, type Piece, type Point, type Progress } from './scene'
import { alphaContours } from './contours'

export type StickerArt = {
  atlas: HTMLImageElement
  x: number
  y: number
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

type Priority = 'high' | 'low' | 'auto'

export function loadImage(file: string, priority: Priority = 'auto'): Promise<HTMLImageElement> {
  const img = new Image()
  img.fetchPriority = priority
  img.src = asset(file)
  return img.decode().then(() => img)
}

function stickerArt(atlas: HTMLImageElement, piece: Piece, [x, y]: number[]): StickerArt {
  const width = piece.width * 2, height = piece.height * 2
  let alpha: Uint8Array | undefined, holes: Uint8Array | undefined
  let matte: HTMLCanvasElement | undefined, ghost: HTMLCanvasElement | undefined
  let contour: Path2D | undefined
  return {
    atlas, x, y, width, height,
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

const stickers = new Map<string, StickerArt>()
const atlasPages: { file: string; parts: Record<string, number[] | undefined> }[] = packed
const pageRequests = new Map<number, Promise<void>>()
let baseRequest: Promise<HTMLImageElement> | undefined

export function loadStickerPage(number: number, priority: Priority = 'auto') {
  const pending = pageRequests.get(number)
  if (pending) return pending
  const page = atlasPages[number]
  const request = loadImage(page.file, priority).then(image => {
    for (const piece of scene.pieces) {
      if (piece.page !== number) continue
      const origin = page.parts[piece.id]
      if (!origin) throw new Error(`贴纸图集缺件：${piece.id}`)
      stickers.set(piece.id, stickerArt(image, piece, origin))
    }
  }).catch(error => {
    pageRequests.delete(number)
    throw error
  })
  pageRequests.set(number, request)
  return request
}

export async function loadArt(progress: Progress) {
  baseRequest ??= loadImage(scene.base, 'high').catch(error => {
    baseRequest = undefined
    throw error
  })
  const pages = new Set(progress.placed.map(id => byId.get(id)!.page))
  for (const action of progress.history) {
    if (action.kind === 'remove') pages.add(byId.get(action.id)!.page)
  }
  pages.delete(progress.page)
  const [base] = await Promise.all([
    baseRequest, loadStickerPage(progress.page, 'high'), ...[...pages].map(number => loadStickerPage(number)),
  ])
  return { base, stickers }
}
export type Art = Awaited<ReturnType<typeof loadArt>>

export function hitPixel(art: StickerArt, p: Point, radius: number) {
  const x = p.x * 2, y = p.y * 2
  if (x < -radius * 2 || y < -radius * 2 || x > art.width + radius * 2 || y > art.height + radius * 2) return
  const alpha = art.alpha
  if (x >= 0 && y >= 0 && x < art.width && y < art.height) {
    const index = Math.floor(y) * art.width + Math.floor(x)
    if (alpha[index] >= 70) return { distance: 0, grip: p }
    if (art.holes[index]) return
  }
  if (radius <= 0) return
  let gap = radius * 2 + .001
  let grip: Point | undefined
  for (let py = Math.max(0, Math.floor(y - gap)); py <= Math.min(art.height - 1, Math.ceil(y + gap)); py++) {
    for (let px = Math.max(0, Math.floor(x - gap)); px <= Math.min(art.width - 1, Math.ceil(x + gap)); px++) {
      if (alpha[py * art.width + px] < 96) continue
      const d = Math.hypot(px + .5 - x, py + .5 - y)
      if (d >= gap) continue
      gap = d
      grip = { x: (px + .5) / 2, y: (py + .5) / 2 }
    }
  }
  if (grip) return { distance: gap / 2, grip }
}
