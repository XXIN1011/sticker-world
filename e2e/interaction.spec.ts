import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { item, Player } from './player'

test('落点虚线跟随贴纸剪影，靠近后给落贴反馈，松手才吸附', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  const shelf = item('p1-54')
  const from = await game.sheet(shelf)
  const raisedTop = await game.board(shelf, { local: [136, 3], from: true })
  const cutoutCorner = await game.board(shelf, { local: [350, 6], from: true })
  const move = async (position: typeof from) => {
    if (isMobile) await game.touchEvent('touchMove', [position])
    else await page.mouse.move(position.x, position.y)
  }
  const pickUp = async (position: typeof from) => {
    if (isMobile) await game.touchEvent('touchStart', [position])
    else {
      await move(position)
      await page.mouse.down()
    }
  }
  const release = async () => {
    if (isMobile) await game.touchEvent('touchEnd', [])
    else await page.mouse.up()
  }
  const outlineAt = (point: typeof from) => page.locator('#stage canvas').last().evaluate((canvas: HTMLCanvasElement, point) => {
    const box = canvas.getBoundingClientRect()
    const ratio = canvas.width / box.width
    const ctx = canvas.getContext('2d')!
    const stripe = ctx.getImageData((point.x - box.left - 6) * ratio, (point.y - box.top - 2) * ratio, 12 * ratio, 4 * ratio).data
    return stripe.some((channel, i) => i % 4 === 3 && channel > 220)
  }, point)
  const far = { x: -86, y: 57 }
  await pickUp(from)
  await move({ x: from.x - 8, y: from.y - 10 })
  await expect(page.locator('#work-note')).toContainText('拿起了烤炉下层木架')
  expect(await outlineAt(raisedTop)).toBe(false)
  await move(await game.board(shelf, { nudge: far }))
  await expect(page.locator('#work-note')).toHaveText('沿着虚线轮廓对准贴纸。')
  await expect.poll(() => outlineAt(raisedTop)).toBe(true)
  expect(await outlineAt(cutoutCorner)).toBe(false)
  if (process.env.VISUAL_CAPTURE) {
    await mkdir('art-check/review', { recursive: true })
    await page.screenshot({ path: `art-check/review/${isMobile ? 'mobile' : 'desktop'}-placement-outline.png`, scale: 'css' })
  }
  await release()
  await game.count(0)
  await expect(page.locator('#work-note')).toContainText('已暂放')
  await expect.poll(() => outlineAt(raisedTop)).toBe(true)

  await pickUp(await game.board(shelf, { from: true, nudge: far }))
  await move(await game.board(shelf, { nudge: { x: isMobile ? 18 : 12, y: 0 } }))
  await expect(page.locator('#work-note')).toHaveText('已对准，松手确认。')
  await game.count(0)
  await release()
  await game.count(1)
})

test('前置反馈只在近处落贴时出现，参考图保留缩放与暂放', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 640 })
  const game = new Player(page, isMobile)
  await game.start()
  const putBack = page.getByRole('button', { name: '放回贴纸页' })
  const putBackSticker = () => isMobile ? putBack.tap() : putBack.click()
  await page.getByRole('button', { name: '放大底卡' }).click()
  await expect(page.locator('#zoom-reset')).toHaveText('132%')
  await game.place('p1-104', { zoom: 1.32, nudge: { x: 31, y: 21 } })
  await expect(page.locator('#work-note')).toContainText('已暂放')
  await expect(page.locator('#board-feedback')).toBeInViewport()
  await expect(page.locator('#board-feedback-title')).toHaveText('位置还没对上')
  if (process.env.VISUAL_CAPTURE && isMobile) {
    await mkdir('art-check/review', { recursive: true })
    await page.screenshot({ path: 'art-check/review/mobile-drop-feedback.png', scale: 'css' })
  }
  await putBackSticker()
  await expect(page.locator('#board-feedback')).toBeHidden()
  await game.place('p1-104', { zoom: 1.32 })
  await expect(page.locator('#work-note')).toContainText('先贴接应的精灵')
  await expect(page.locator('#board-feedback')).toBeInViewport()
  await expect(page.locator('#board-feedback-title')).toHaveText('先贴接应的精灵')
  await game.count(0)
  await page.getByRole('button', { name: '查看成品' }).click()
  await page.getByRole('button', { name: '放大参考图' }).click()
  await expect(page.locator('#reference-zoom')).toHaveText('150%')
  await page.getByRole('button', { name: '关闭成品参考' }).click()
  await expect(page.locator('#zoom-reset')).toHaveText('132%')
  await expect(putBack).toBeVisible()
  await putBackSticker()
  await expect(page.locator('#board-feedback')).toBeHidden()
  await game.place('p1-93', { zoom: 1.32 })
  await game.count(1)
  await game.place('p1-104', { zoom: 1.32 })
  await game.count(2)
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(1)
})

test('成品参考放大后可以拖动查看，松手结束鼠标拖动', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  await page.getByRole('button', { name: '查看成品' }).click()
  const zoomIn = page.getByRole('button', { name: '放大参考图' })
  await zoomIn.click()
  await zoomIn.click()
  await zoomIn.click()
  await expect(page.locator('#reference-zoom')).toHaveText('250%')

  const scroll = page.locator('#reference-scroll')
  const position = () => scroll.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }))
  const box = (await scroll.boundingBox())!
  const start = { x: box.x + box.width * .62, y: box.y + box.height * .62 }
  const end = { x: start.x - 110, y: start.y - 100 }
  const before = await position()
  await game.drag(start, end)
  await expect.poll(async () => (await position()).x).toBeGreaterThan(before.x + 25)
  await expect.poll(async () => (await position()).y).toBeGreaterThan(before.y + 25)
  if (!isMobile) {
    const after = await position()
    await page.mouse.move(end.x + 45, end.y + 42)
    expect(await position()).toEqual(after)
    await game.drag(end, start)
    expect(await position()).toEqual(before)
  }
  await page.getByRole('button', { name: '关闭成品参考' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await game.count(0)
})

test('透明处可以点穿，实心处能夹住，松手到区外保持稳定', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  const tray = item('p1-104')
  await game.drag(await game.sheet(tray, [258, 24]), await game.board(tray))
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeHidden()
  await expect(page.locator('#work-note')).toContainText('点「分区放大」')
  await game.drag(await game.sheet(tray), { x: 12, y: 17 })
  await game.count(0)
  await expect(page.locator('#work-note')).toContainText('回到刚才')
  await game.place('p1-93')
  await game.place('p1-104')
  await game.count(2)
  await game.drag(await game.board(tray, { from: true }), await game.sheet(tray))
  await game.count(1)
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(2)
})

test('触摸中途加入第二指或取消后，可以重新拿起同一片', async ({ page, isMobile }) => {
  test.skip(!isMobile, '使用 Chromium 触摸输入')
  const game = new Player(page, true)
  await game.start()
  const tray = item('p1-104')
  const place = await game.sheet(tray)
  const move = { x: place.x - 12, y: place.y - 12 }
  await game.touchEvent('touchStart', [place])
  await game.touchEvent('touchMove', [move])
  await expect(page.locator('#work-note')).toContainText('拿起了不锈钢托盘')
  await game.touchEvent('touchStart', [move, { x: move.x - 55, y: move.y + 14 }])
  await game.touchEvent('touchMove', [await game.board(tray), { x: move.x - 59, y: move.y + 14 }])
  await game.touchEvent('touchEnd', [])
  await game.count(0)
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeHidden()
  await game.touchEvent('touchStart', [place])
  await game.touchEvent('touchMove', [move])
  await game.touchEvent('touchCancel', [])
  await expect(page.locator('#work-note')).toContainText('回到刚才')
  await game.place('p1-93')
  await game.place('p1-104')
  await game.count(2)
})
