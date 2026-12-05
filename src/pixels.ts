import { asset, scene, type Point } from './scene'
import { alphaContours } from './contours'

export type StickerArt = {
  image: HTMLImageElement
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

export function loadImage(file: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.src = asset(file)
  return img.decode().then(() => img)
}

function stickerArt(image: HTMLImageElement): StickerArt {
  const width = image.naturalWidth, height = image.naturalHeight
  const matte = canvas(width, height), ghost = canvas(width, height)
  const ctx = matte.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, width, height)
  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = data.data[i * 4 + 3]
  const holes = enclosedTransparency(alpha, width, height)
  const contour = new Path2D()
  for (const [start, ...edge] of alphaContours(alpha, width, height)) {
    contour.moveTo(start.x, start.y)
    for (const p of edge) contour.lineTo(p.x, p.y)
    contour.closePath()
  }
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = '#f4dfb6'
  ctx.fillRect(0, 0, width, height)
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
  return { image, matte, ghost, contour, alpha, holes, width, height }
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

export const loadArt = async () => {
  const [base, entries] = await Promise.all([
    loadImage(scene.base),
    Promise.all(scene.pieces.map(async piece => [piece.id, stickerArt(await loadImage(piece.image))] as const)),
  ])
  return { base, stickers: new Map(entries) }
}
export type Art = Awaited<ReturnType<typeof loadArt>>

export function hitPixel(art: StickerArt, p: Point, radius: number) {
  const x = p.x * 2, y = p.y * 2
  if (x >= 0 && y >= 0 && x < art.width && y < art.height) {
    const index = Math.floor(y) * art.width + Math.floor(x)
    if (art.alpha[index] >= 70) return { distance: 0, grip: p }
    if (art.holes[index]) return
  }
  if (radius <= 0 || x < -radius * 2 || y < -radius * 2 || x > art.width + radius * 2 || y > art.height + radius * 2) return
  let gap = radius * 2 + .001
  let grip: Point | undefined
  for (let py = Math.max(0, Math.floor(y - gap)); py <= Math.min(art.height - 1, Math.ceil(y + gap)); py++) {
    for (let px = Math.max(0, Math.floor(x - gap)); px <= Math.min(art.width - 1, Math.ceil(x + gap)); px++) {
      if (art.alpha[py * art.width + px] < 96) continue
      const d = Math.hypot(px + .5 - x, py + .5 - y)
      if (d >= gap) continue
      gap = d
      grip = { x: (px + .5) / 2, y: (py + .5) / 2 }
    }
  }
  if (grip) return { distance: gap / 2, grip }
}
