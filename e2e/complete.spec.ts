import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { item, Player, total } from './player'

const desktopOrder = [
  'window', 'curtain', 'shelf', 'basket', 'baguettes', 'jam', 'loaf',
  'counter', 'tray', 'croissant', 'bun', 'cup', 'bag', 'pastry', 'herb', 'cookies',
  'door', 'hours', 'bell', 'awning', 'sign', 'hanging', 'planter', 'lamp', 'mat', 'crate', 'chalk', 'flowers',
]
const touchOrder = [
  'sign', 'awning', 'door', 'mat', 'lamp', 'planter', 'counter', 'cup', 'tray', 'bun', 'croissant', 'bag', 'window', 'curtain',
  'hanging', 'bell', 'hours', 'crate', 'flowers', 'chalk', 'shelf', 'loaf', 'jam', 'basket', 'baguettes', 'pastry', 'herb', 'cookies',
]

async function saved(page: Page) {
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
}

async function inspectWork(page: Page) {
  const comparison = await page.locator('#actual-work').evaluate(async (work: HTMLCanvasElement) => {
    const img = new Image()
    img.src = './bakery/reference.webp'
    await img.decode()
    const reference = document.createElement('canvas')
    reference.width = work.width
    reference.height = work.height
    const g = reference.getContext('2d')!
    g.drawImage(img, 0, 0)
    const expected = g.getImageData(0, 0, work.width, work.height).data
    const actual = work.getContext('2d')!.getImageData(0, 0, work.width, work.height).data
    let outliers = 0
    let sum = 0
    for (let i = 0; i < actual.length; i++) {
      const error = Math.abs(actual[i] - expected[i])
      sum += error
      if (error > 6) outliers++
    }
    return { outliers, mean: sum / actual.length }
  })
  expect(comparison.mean).toBeLessThan(.1)
  expect(comparison.outliers).toBeLessThan(20)
}

test('两种合法顺序完成 28 片，刷新时恢复页码、完成标记和唯一收藏', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  const order = isMobile ? touchOrder : desktopOrder
  for (let i = 0; i < order.length; i++) {
    await game.place(order[i])
    if (i + 1 < total) await game.count(i + 1)
    if (i === 15) {
      const pageNo = await page.locator('#page-number').innerText()
      await saved(page)
      await page.reload()
      await expect(page.locator('.resume-text')).toHaveText(`已贴 16 / ${total} 片`)
      await page.getByRole('button', { name: '继续贴' }).click()
      await game.count(16)
      await expect(page.locator('#page-number')).toHaveText(pageNo)
    }
  }
  // The save confirmation can arrive before the last sticker settles. Reload from there.
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '查看作品' }).click()
  await expect(page.getByRole('heading', { name: '面包店开张了' })).toBeVisible()
  await expect(page.locator('#stage')).toHaveCount(0)
  await inspectWork(page)
  if (process.env.VISUAL_CAPTURE) {
    await mkdir('art-check/review', { recursive: true })
    await page.screenshot({ path: `art-check/review/${isMobile ? 'mobile' : 'desktop'}-complete.png`, fullPage: true })
  }
  await page.getByRole('button', { name: '收进贴纸册' }).click()
  await saved(page)
  await expect(page.getByRole('heading', { name: '我的贴纸册' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: '贴纸册', exact: true }).click()
  await expect(page.locator('#actual-work')).toHaveCount(1)
  await expect.poll(() => page.locator('#actual-work').evaluate((canvas: HTMLCanvasElement) =>
    canvas.getContext('2d')!.getImageData(300, 300, 1, 1).data[3])).toBe(255)
  await inspectWork(page)
})

test('阻止揭掉承放件，刷新只恢复连续确认、揭回和撤销后的状态', async ({ page, isMobile }) => {
  const game = new Player(page, isMobile)
  await game.start()
  await game.place('counter')
  await game.place('tray')
  await game.place('bun')
  await game.count(3)
  const tray = item('tray')
  await game.drag(await game.board(tray, { from: true }), await game.sheet(tray))
  await expect(page.locator('#work-note')).toHaveText('先揭下芝麻圆面包。')
  const bun = item('bun')
  await game.drag(await game.board(bun, { from: true }), await game.sheet(bun))
  await game.count(2)
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(3)
  await game.place('window', { nudge: { x: 34, y: -32 } })
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeVisible()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.count(3)
  await expect(page.getByRole('button', { name: '放回贴纸页' })).toBeHidden()
  await game.place('window')
  await game.count(4)
})

test('一次写入失败会保留内存进度，重试后可续玩', async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('tested-save-failure')) return
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      const request = original.apply(this, args)
      sessionStorage.setItem('tested-save-failure', 'yes')
      IDBObjectStore.prototype.put = original
      this.transaction.abort()
      return request
    }
  })
  const game = new Player(page, isMobile)
  await game.start()
  await game.place('window')
  await game.count(1)
  await expect(page.locator('#save-status')).toHaveText('当前进度尚未保存')
  await game.place('curtain')
  await game.count(2)
  await page.getByRole('button', { name: '重试保存' }).click()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.count(2)
})

test('从第一页恢复时能撤销对第二页贴纸的揭回', async ({ page, isMobile }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const game = new Player(page, isMobile)
  await game.start()
  const chalk = item('chalk')
  await game.place(chalk.id)
  await game.count(1)
  await game.drag(await game.board(chalk, { from: true }), await game.sheet(chalk))
  await game.count(0)
  await page.getByRole('button', { name: '上一页' }).click()
  await expect(page.locator('#page-number')).toHaveText('1 / 2')
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '开始贴' }).click()
  await expect(page.locator('#page-number')).toHaveText('1 / 2')
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(1)
  await saved(page)
  expect(errors).toEqual([])
})
