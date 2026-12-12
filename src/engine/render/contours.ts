import type { Point } from '../core/rules'

const cutoff = 96.5
// Marching squares. Edges are numbered clockwise from the top.
const segments = [
  [], [[3, 0]], [[0, 1]], [[3, 1]],
  [[1, 2]], [[3, 0], [1, 2]], [[0, 2]], [[2, 3]],
  [[2, 3]], [[0, 2]], [[0, 1], [2, 3]], [[1, 2]],
  [[3, 1]], [[0, 1]], [[3, 0]], [],
]
type Vertex = { point: Point; neighbors: number[] }

export function alphaContours(alpha: Uint8Array, width: number, height: number): Point[][] {
  const vertices = new Map<number, Vertex>()
  const stride = (width + 2) * 2
  const sample = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height ? alpha[y * width + x] : 0
  const fraction = (a: number, b: number) => (cutoff - a) / (b - a)

  function connect(a: number, b: number, point: () => Point) {
    const known = vertices.get(a)
    if (known) known.neighbors.push(b)
    else vertices.set(a, { point: point(), neighbors: [b] })
  }

  for (let y = 0; y <= height; y++) {
    for (let x = 0; x <= width; x++) {
      const tl = sample(x - 1, y - 1), tr = sample(x, y - 1)
      const br = sample(x, y), bl = sample(x - 1, y)
      const mask = Number(tl >= cutoff) | (Number(tr >= cutoff) << 1) |
        (Number(br >= cutoff) << 2) | (Number(bl >= cutoff) << 3)
      if (mask === 0 || mask === 15) continue
      const cell = y * stride + 2 * x
      const edges = [cell, cell + 3, cell + stride, cell + 1]
      const intersection = (edge: number): Point => {
        switch (edge) {
          case 0: return { x: x - .5 + fraction(tl, tr), y: y - .5 }
          case 1: return { x: x + .5, y: y - .5 + fraction(tr, br) }
          case 2: return { x: x - .5 + fraction(bl, br), y: y + .5 }
          default: return { x: x - .5, y: y - .5 + fraction(tl, bl) }
        }
      }
      for (const [a, b] of segments[mask]) {
        connect(edges[a], edges[b], () => intersection(a))
        connect(edges[b], edges[a], () => intersection(b))
      }
    }
  }

  // The transparent border closes silhouettes that touch the edge of the image.
  const contours: Point[][] = []
  for (const start of vertices.keys()) {
    const contour: Point[] = []
    let previous = -1, current = start
    let vertex = vertices.get(current)
    while (vertex) {
      contour.push(vertex.point)
      vertices.delete(current)
      const [first, second] = vertex.neighbors
      const next = first === previous ? second : first
      previous = current
      current = next
      vertex = vertices.get(current)
    }
    if (contour.length > 2) contours.push(contour)
  }
  return contours
}
