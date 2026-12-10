import { expect, test } from '@playwright/test'
import flower from '../src/flower-stall/scene.json' with { type: 'json' }
import { Player } from './player'
import { GroceryPlayer } from './grocery-player'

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
  const game = new Player(page, false)
  await game.place('window')
  await game.count(1)
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).tap()
  await game.count(1)
  expect(errors).toEqual([])
})

test('花摊在 iPhone 模拟视口的 WebKit 中可以切换、拖贴、翻页和续玩', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./')
  await page.getByRole('link', { name: flower.name }).tap()
  const game = new Player(page, false, flower)
  await game.start({ navigate: false })
  await game.place('rack')
  await game.place('watering')
  await game.count(2)
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).tap()
  await game.count(2)
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  expect(errors).toEqual([])
})

test('杂货铺在 iPhone 模拟视口的 WebKit 中可跳到到货区、叠贴并续玩', async ({ page }) => {
  const game = new GroceryPlayer(page, false)
  await game.start()
  await game.go(11)
  const camera = await game.camera()
  await game.land('delivery-box', camera)
  await game.land('delivery-bottles', camera)
  await game.land('delivery-flap', camera)
  await game.gestures.count(3)
  await game.saved()
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).tap()
  await game.gestures.count(3)
  await expect(page.locator('#sheet-select')).toHaveValue('11')
  await expect(page.locator('#region-select')).toHaveValue('stock')
})
