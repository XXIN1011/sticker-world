import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { item, Player } from './player'

test('双指缩放、空白平移和横竖切换保留当前纸页与暂放贴纸', async ({ page, isMobile }) => {
  test.skip(!isMobile, '使用 Chromium 触摸输入')
  await page.setViewportSize({ width: 360, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const game = new Player(page, true)
  await game.start()
  await expect(page.getByRole('button', { name: '提示', exact: true })).toBeInViewport()
  const board = (await page.locator('#board-window').boundingBox())!
  const center = { x: board.x + board.width / 2, y: board.y + board.height / 2 }
  await game.touchEvent('touchStart', [{ x: center.x - 30, y: center.y }, { x: center.x + 30, y: center.y }])
  await game.touchEvent('touchMove', [{ x: center.x - 45, y: center.y }, { x: center.x + 45, y: center.y }])
  await game.touchEvent('touchEnd', [])
  await expect(page.locator('#zoom-reset')).toHaveText('150%')
  const renderedBoard = () => page.locator('#stage canvas').first().evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const before = await renderedBoard()
  await game.drag({ x: center.x, y: center.y }, { x: center.x + 30, y: center.y + 22 })
  await expect.poll(renderedBoard).not.toBe(before)
  await page.getByRole('button', { name: '重置底卡缩放' }).click()
  await game.place('p1-93', { nudge: { x: -25, y: -25 } })
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeVisible()
  await page.getByRole('button', { name: '下一页' }).click()
  await page.setViewportSize({ width: 640, height: 360 })
  await expect(page.locator('#page-number')).toHaveText('2 / 3')
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeVisible()
  await expect(page.locator('#work-note')).toHaveText('接应的精灵已暂放，拖向虚线轮廓即可调整。')
  await expect.poll(() => page.locator('#stage canvas').first().evaluate((canvas: HTMLCanvasElement) => {
    const card = document.querySelector('#board-window')!.getBoundingClientRect()
    const stage = canvas.getBoundingClientRect()
    const x = (card.left + card.width / 2 - stage.left) * canvas.width / stage.width
    const y = (card.top + card.height / 2 - stage.top) * canvas.height / stage.height
    return canvas.getContext('2d')!.getImageData(x, y, 1, 1).data[3]
  })).toBe(255)
  if (process.env.VISUAL_CAPTURE) {
    await mkdir('art-check/review', { recursive: true })
    await page.screenshot({ path: 'art-check/review/mobile-landscape.png', fullPage: true, scale: 'css' })
  }
  await page.setViewportSize({ width: 360, height: 640 })
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeVisible()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.getByRole('button', { name: '放回贴纸页' }).click()
  await game.place('p1-93')
  await game.count(1)
})

test('失去指针捕获、页面隐藏或窗口变动中断搬运并恢复纸页', async ({ page, isMobile }) => {
  test.skip(isMobile, '鼠标指针测试')
  const game = new Player(page, false)
  await game.start()
  const tray = item('p1-104')
  async function lift() {
    const from = await game.sheet(tray)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x - 32, from.y - 25, { steps: 3 })
    await expect(page.locator('#work-note')).toContainText('拿起了不锈钢托盘')
  }
  await page.locator('#desk').evaluate(node => {
    node.addEventListener('pointerdown', event => {
      node.dataset.pointer = String((event as PointerEvent).pointerId)
    })
  })
  await lift()
  await page.locator('#desk').evaluate(node => node.releasePointerCapture(Number(node.dataset.pointer)))
  await page.mouse.move(4, 4)
  await page.mouse.up()
  await expect(page.locator('#work-note')).toContainText('回到刚才的位置')
  await lift()
  await page.evaluate(() => {
    // Simulate visibility loss while native mouse input is held.
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'hidden')
  })
  await page.mouse.up()
  await expect(page.locator('#work-note')).toContainText('回到刚才的位置')
  await lift()
  await page.setViewportSize({ width: 900, height: 780 })
  await expect(page.locator('#work-note')).toContainText('回到刚才的位置')
  await page.mouse.up()
  await game.count(0)
  await game.place('p1-93')
  await game.place('p1-104')
  await game.count(2)
})
