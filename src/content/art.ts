import type { Progress } from '../engine/core/rules'
import type { Scene } from './catalog'
import { stickerArt, type StickerArt } from '../engine/render/pixels'

type Priority = 'high' | 'low' | 'auto'

function loadImage(url: string, priority: Priority = 'auto'): Promise<HTMLImageElement> {
  const img = new Image()
  img.fetchPriority = priority
  img.src = url
  return img.decode().then(() => img)
}

type ArtCache = {
  stickers: Map<string, StickerArt>
  papers: Map<number, HTMLImageElement>
  pageRequests: Map<number, Promise<void>>
  baseRequest?: Promise<HTMLImageElement>
}
let caches = new WeakMap<Scene, ArtCache>()
export function releaseArt() { caches = new WeakMap() }
function cacheFor(scene: Scene) {
  let cache = caches.get(scene)
  if (!cache) {
    cache = { stickers: new Map(), papers: new Map(), pageRequests: new Map() }
    caches.set(scene, cache)
  }
  return cache
}

export function loadStickerPage(scene: Scene, number: number, priority: Priority = 'auto', boardOnly = false) {
  const { stickers, pageRequests, papers } = cacheFor(scene)
  const pending = pageRequests.get(number)
  if (pending) return pending
  const page = scene.atlases[number]
  const paper = !boardOnly && scene.pages[number].paper
  const request = Promise.all([
    loadImage(scene.asset(page.file), priority),
    paper && loadImage(scene.asset(paper), priority),
  ]).then(([image, backing]) => {
    if (backing) papers.set(number, backing)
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

export async function loadArt(scene: Scene, progress: Progress, boardOnly = false) {
  if (boardOnly) releaseArt()
  const cache = cacheFor(scene)
  cache.baseRequest ??= loadImage(scene.asset(scene.base), 'high').catch(error => {
    cache.baseRequest = undefined
    throw error
  })
  const pages = new Set(progress.placed.map(id => scene.byId.get(id)!.page))
  for (const action of progress.history) {
    if (action.kind === 'remove') pages.add(scene.byId.get(action.id)!.page)
  }
  pages.delete(progress.page)
  const [base] = await Promise.all([
    cache.baseRequest, loadStickerPage(scene, progress.page, 'high', boardOnly), ...[...pages].map(number => loadStickerPage(scene, number, 'auto', boardOnly)),
  ])
  if (boardOnly && caches.get(scene) === cache) caches.delete(scene)
  return { base, stickers: cache.stickers, papers: cache.papers, scene }
}
export type Art = Awaited<ReturnType<typeof loadArt>>
