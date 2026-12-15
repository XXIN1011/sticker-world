import { expect, test } from '@playwright/test'
import { Player } from './player'

test('iPhone 模拟视口的 WebKit 加载画板，支持参考图和续玩', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./')
  await page.getByRole('button', { name: '开始贴' }).tap()
  await expect(page.locator('#board-window')).toBeVisible()
  await page.getByRole('button', { name: '查看成品' }).tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: '关闭成品参考' }).tap()
  // WebKit Playwright exposes touch taps and mouse dragging in the emulated viewport.
  await expect(page.locator('#sections')).toHaveText('整页')
  await page.locator('#sections').tap()
  await expect(page.locator('#sections')).toHaveText('分区放大')
  const game = new Player(page, false)
  await game.place('p1-25')
  await game.count(1)
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).tap()
  await game.count(1)
  expect(errors).toEqual([])
})
