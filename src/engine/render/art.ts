import type { Scene } from '../core/rules'
import type { StickerArt } from './pixels'

// All resources passed into Desk are already decoded.
export type Art = {
  scene: Scene
  base: HTMLImageElement
  papers: ReadonlyMap<number, HTMLImageElement>
  stickers: ReadonlyMap<string, StickerArt>
}
