import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import grocery from '../src/grocery/scene.json' with { type: 'json' }
import { GroceryPlayer, groceryItem } from './grocery-player'

test('录制杂货铺逐层拖贴', async ({ browser, baseURL, isMobile }) => {
  test.skip(!process.env.GROCERY_DEMO || isMobile, '只在请求录制时运行桌面实操')
  test.setTimeout(190_000)
  const directory = 'art-check/grocery/reference-rework'
  await mkdir(directory, { recursive: true })
  const context = await browser.newContext({
    baseURL: process.env.GROCERY_DEMO_BASE_URL ?? baseURL,
    viewport: { width: 1320, height: 850 }, recordVideo: { dir: directory, size: { width: 1320, height: 850 } },
  })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const cursor = document.createElement('div')
      cursor.style.cssText = 'position:fixed;z-index:9999;left:-30px;top:-30px;width:18px;height:18px;pointer-events:none;border:2px solid #fff4d7;border-radius:50%;background:#39675588;box-shadow:0 0 0 1px #2b5046;transform:translate(-50%,-50%)'
      document.body.append(cursor)
      document.addEventListener('pointermove', event => {
        cursor.style.left = event.clientX + 'px'
        cursor.style.top = event.clientY + 'px'
      }, { passive: true })
    })
  })
  const game = new GroceryPlayer(page, false)
  const placed = new Set<string>()
  const video = page.video()!
  const pause = (ms: number) => page.waitForTimeout(ms)
  let camera: Awaited<ReturnType<GroceryPlayer['camera']>>
  let complete = false

  async function openSheet(index: number) {
    await game.go(index)
    camera = await game.camera()
  }

  async function land(id: string, slow = false) {
    const item = groceryItem(id)
    if (!slow) await game.land(id, camera)
    else {
      const to = await game.destination(item, camera)
      const from = await game.gestures.sheet(item)
      await page.mouse.move(from.x + 42, from.y + 18, { steps: 8 })
      await page.mouse.move(from.x, from.y, { steps: 5 })
      await pause(380)
      await page.mouse.down()
      await page.mouse.move(from.x - 38, from.y + 10, { steps: 8 })
      await pause(220)
      await page.mouse.move(to.x + 23, to.y - 19, { steps: 13 })
      await pause(480)
      await page.mouse.move(to.x, to.y, { steps: 8 })
      await pause(300)
      await page.mouse.up()
      await pause(490)
    }
    placed.add(id)
    await game.gestures.count(placed.size)
  }

  try {
    await game.start()
    await pause(1200)
    await openSheet(0)
    for (const id of ['side-shop','threshold','store-entry','store-door-left','store-door-right','store-sign']) {
      await land(id, id === 'store-door-left' || id === 'store-sign')
    }
    await pause(500)
    await page.locator('#board-window').screenshot({ path: directory + '/11-storefront-in-game.png' })
    await land('awning', true)
    await pause(1000)
    await openSheet(4)
    await pause(1000)
    await page.getByRole('button', { name: '查看成品' }).click()
    await page.getByRole('button', { name: '当前区域' }).click()
    await expect(page.locator('#reference-scroll img')).toHaveAttribute('src',/grocery\/reference\.webp$/)
    await pause(1900)
    await page.getByRole('button', { name: '关闭成品参考' }).click()

    for (const item of grocery.pieces.filter(piece => piece.page === 4)) {
      await land(item.id, ['fridge-shell', 'fridge-rail-1', 'fridge-back-1-1'].includes(item.id))
    }
    await openSheet(5)
    for (const item of grocery.pieces.filter(piece => piece.page === 5)) {
      await land(item.id, ['fridge-front-1-1', 'fridge-door-left', 'fridge-door-right'].includes(item.id))
    }
    await pause(1550)
    await openSheet(7)
    for (const id of ['island-crate-1','offer-12','offer-1','offer-4','offer-15']) await land(id, true)
    await pause(1450)
    await openSheet(11)
    for (const id of ['delivery-box','delivery-bottles','delivery-flap','delivery-note']) await land(id, true)
    await pause(1500)
    await openSheet(1)
    for (const id of ['candy-shelf','candy-rear-2-2','candy-rear-2-3']) await land(id, id !== 'candy-rear-2-2')
    await openSheet(2)
    for (const id of ['candy-front-2-2','candy-front-2-3','candy-open-lid','candy-scoop']) await land(id, id !== 'candy-front-2-2')
    await pause(2200)
    await page.locator('#zoom-reset').click()
    await pause(1400)
    complete = true
  } finally {
    await context.close()
    if (complete) await video.saveAs(directory + '/07-live-play.webm')
    await video.delete()
  }
})
