import { expect, type Page } from '@playwright/test'
import grocery from '../src/grocery/scene.json' with { type: 'json' }
import { Player } from './player'

export type GroceryPiece = typeof grocery.pieces[number]
type Point = { x: number; y: number }
type Camera = Point & { scale: number; region?: string }

export const groceryItem = (id: string) => {
  const item = grocery.pieces.find(entry => entry.id === id)
  if (!item) throw new Error('Missing grocery sticker: ' + id)
  return item
}

export class GroceryPlayer {
  readonly gestures: Player

  constructor(readonly page: Page, readonly mobile: boolean) {
    this.gestures = new Player(page, mobile, grocery)
  }

  async start() {
    await this.page.goto('./')
    await this.page.getByRole('link', { name: grocery.name, exact: true }).click()
    await this.gestures.start({ navigate: false })
  }

  async go(pageIndex: number, area = grocery.pages[pageIndex].region) {
    const sheets = this.page.locator('#sheet-select')
    if (await sheets.inputValue() !== String(pageIndex)) await sheets.selectOption(String(pageIndex))
    await expect(this.page.locator('#page-number')).toHaveText(`${pageIndex + 1} / ${grocery.pages.length}`)
    await expect(sheets).toHaveValue(String(pageIndex))
    const regions = this.page.locator('#region-select')
    if (await regions.inputValue() !== area) await regions.selectOption(area)
    await expect(regions).toHaveValue(area)
  }

  async saved() {
    await expect(this.page.locator('#save-status')).toHaveText('已保存到此浏览器')
  }

  async camera(): Promise<Camera> {
    await this.saved()
    return this.page.evaluate(version => new Promise<Camera>((resolve, reject) => {
      const dbRequest = indexedDB.open('sticker-atelier', 1)
      dbRequest.onerror = () => reject(dbRequest.error)
      dbRequest.onsuccess = () => {
        const db = dbRequest.result
        const tx = db.transaction('works')
        const read = tx.objectStore('works').get('grocery:' + version)
        read.onsuccess = () => resolve(read.result.progress.camera)
        read.onerror = () => reject(read.error)
        tx.oncomplete = () => db.close()
      }
    }), grocery.version)
  }

  async screen(point: Point, camera: Camera) {
    const view = (await this.page.locator('#board-window').boundingBox())!
    const scale = camera.scale * Math.min(view.width / grocery.width, view.height / grocery.height)
    return { x: view.x + view.width / 2 + (point.x - camera.x) * scale,
      y: view.y + view.height / 2 + (point.y - camera.y) * scale }
  }

  async destination(piece: GroceryPiece, camera: Camera, nudge: Point = {x:0,y:0}) {
    const to = await this.screen({ x: piece.target[0] + piece.pick[0], y: piece.target[1] + piece.pick[1] }, camera)
    return { x: to.x + nudge.x, y: to.y + nudge.y + (this.mobile ? 29 : 0) }
  }

  async land(id: string, camera: Camera, nudge?: Point) {
    const piece = groceryItem(id)
    const from = await this.gestures.sheet(piece)
    const to = await this.destination(piece, camera, nudge)
    await this.gestures.drag(from, to)
  }
}
