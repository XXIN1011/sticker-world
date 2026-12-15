import { expect, type CDPSession, type Page } from '@playwright/test'
import type { Piece, SceneData } from '../src/engine/core/rules'
import scene from '../src/picnic/scene.json' with { type: 'json' }

type Point = { x: number; y: number }
export type Item = Piece
export const item = (id: string) => scene.pieces.find(piece => piece.id === id)!

export class Player {
  private touch?: CDPSession

  constructor(readonly page: Page, readonly mobile: boolean, private kit: SceneData = scene) {}

  async start({ navigate = true, label = '开始贴', whole = true } = {}) {
    if (navigate) await this.page.goto('./')
    await this.page.getByRole('button', { name: label }).click()
    await expect(this.page.locator('#board-window')).toBeVisible()
    // Existing precision probes address the printed sheet's original coordinates.
    if (whole && await this.page.locator('#sections[aria-pressed=true]').count()) {
      await this.page.locator('#sections').click()
      await expect(this.page.locator('#sections')).toHaveAttribute('aria-pressed','false')
    }
    await this.page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    if (this.mobile) this.touch = await this.page.context().newCDPSession(this.page)
  }

  private async fit(selector: string, width: number, height: number) {
    const r = (await this.page.locator(selector).boundingBox())!
    const scale = Math.min(r.width / width, r.height / height)
    return { x: r.x + (r.width - width * scale) / 2, y: r.y + (r.height - height * scale) / 2, scale }
  }

  async sheet(piece: Item, local = piece.pick) {
    const spec = this.kit.pages[piece.page]
    const fit = await this.fit('#sheet-window', spec.width, spec.height)
    const [x, y, size] = piece.sheet
    return {
      x: fit.x + (x + (local[0] - piece.width / 2) * size) * fit.scale,
      y: fit.y + (y + (local[1] - piece.height / 2) * size) * fit.scale,
    }
  }

  async board(piece: Item, options: { nudge?: Point; from?: boolean; zoom?: number; local?: number[] } = {}) {
    const { nudge = { x: 0, y: 0 }, from = false, zoom = 1, local = piece.pick } = options
    const fit = await this.fit('#board-window', this.kit.width, this.kit.height)
    const coordinate = (start: number, size: number, value: number, extra: number) => start + size / 2 * fit.scale + (value - size / 2) * fit.scale * zoom + extra
    return {
      x: coordinate(fit.x, this.kit.width, piece.target[0] + local[0], nudge.x),
      y: coordinate(fit.y, this.kit.height, piece.target[1] + local[1], nudge.y) + (this.mobile && !from ? 29 : 0),
    }
  }

  async touchEvent(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', points: Point[]) {
    await this.touch!.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) })
  }

  async drag(from: Point, to: Point) {
    if (this.mobile) {
      await this.touchEvent('touchStart', [from])
      for (const t of [.18, .47, .76, 1]) {
        await this.touchEvent('touchMove', [{ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }])
      }
      await this.touchEvent('touchEnd', [])
    } else {
      await this.page.mouse.move(from.x, from.y)
      await this.page.mouse.down()
      await this.page.mouse.move(to.x, to.y, { steps: 6 })
      await this.page.mouse.up()
    }
  }

  async place(id: string, options: { nudge?: Point; zoom?: number; local?: number[] } = {}) {
    const piece = this.kit.pieces.find(piece => piece.id === id)!
    const current = Number((await this.page.locator('#page-number').innerText()).split('/')[0]) - 1
    if (current !== piece.page) {
      await this.page.locator(current < piece.page ? '#next' : '#previous').click()
      await expect(this.page.locator('#page-number')).toHaveText(`${piece.page + 1} / ${this.kit.pages.length}`)
    }
    await this.drag(await this.sheet(piece, options.local), await this.board(piece, options))
  }

  async count(count: number) {
    await expect(this.page.locator('#count')).toHaveText(`${count} / ${this.kit.pieces.length}`)
  }
}
