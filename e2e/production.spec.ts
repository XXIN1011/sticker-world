import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { item, Player } from './player'

test('生产构建在两层子路径能加载全部素材，控制台无错误', async ({ page }, info) => {
  const errors: string[] = []
  const files: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', entry => { if (entry.type() === 'error' || entry.type() === 'warning') errors.push(entry.text()) })
  page.on('requestfailed', request => errors.push(`${request.failure()?.errorText}: ${request.url()}`))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`${response.status()}: ${response.url()}`)
    const match = new URL(response.url()).pathname
    if (/\.(png|webp|css|js|woff2|svg)$/.test(match)) files.push(match)
  })
  const game = new Player(page, false)
  await page.goto('./')
  await expect(page.getByRole('heading', { name: '街角面包店' })).toBeVisible()
  if (process.env.VISUAL_CAPTURE) {
    await mkdir('art-check/review', { recursive: true })
    await page.evaluate(() => document.fonts.ready)
    await page.locator('.print-aperture img').evaluate((img: HTMLImageElement) => img.decode())
    await page.screenshot({ path: 'art-check/review/desktop-home.png', fullPage: true })
  }
  await game.start({ navigate: false })
  await game.place('window')
  await game.count(1)
  if (process.env.VISUAL_CAPTURE) {
    await page.screenshot({ path: 'art-check/review/desktop-desk.png', fullPage: true })
    const cup = item('cup')
    const grip = await game.sheet(cup)
    await page.mouse.move(grip.x, grip.y)
    await page.mouse.down()
    await page.mouse.move(grip.x - 11, grip.y - 18, { steps: 6 })
    await page.screenshot({ path: 'art-check/review/desktop-peel.png', fullPage: true })
    await page.mouse.move(3, 4)
    await page.mouse.up()
    await page.setViewportSize({ width: 393, height: 851 })
    await page.getByRole('button', { name: '回到套装' }).click()
    await page.screenshot({ path: 'art-check/review/mobile-home.png', fullPage: true })
    await page.getByRole('button', { name: '继续贴' }).click()
    await page.screenshot({ path: 'art-check/review/mobile-desk.png', fullPage: true })
  }
  await page.getByRole('button', { name: '查看成品' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: '关闭成品参考' }).click()
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  for (const image of ['cover.webp', 'base.webp', 'sheet-fixtures.webp', 'sheet-display.webp']) {
    expect(files.some(file => file.endsWith(`/bakery/${image}`))).toBe(true)
  }
  expect(files.some(file => /\/bakery\/[^/]+\.png$/.test(file))).toBe(false)
  expect(files.every(file => file.startsWith('/sticker-demo/corner/'))).toBe(true)
  expect(errors).toEqual([])
  await info.attach('production-loaded-assets', { body: [...new Set(files)].join('\n'), contentType: 'text/plain' })
})
