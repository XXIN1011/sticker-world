import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import flower from '../src/flower-stall/scene.json' with { type: 'json' }
import { Player } from './player'

const major = ['rack', 'cart', 'sign', 'crate', 'ground-bucket']
const arrangements = [
  'primrose', 'tulips', 'bluebells', 'fern', 'geranium', 'oxalis', 'rosemary', 'violas',
  'seedlings', 'cream-flowers', 'vase', 'dahlia-can', 'cart-tag', 'bucket', 'spill', 'cloth',
]
const ground = ['watering', 'kraft-bunch', 'plum-bunch', 'secateurs', 'fallen-leaves']
const bakeryRemainder = [
  'curtain', 'shelf', 'basket', 'baguettes', 'jam', 'loaf', 'tray', 'croissant', 'bun', 'cup', 'bag',
  'pastry', 'herb', 'cookies', 'door', 'hours', 'bell', 'awning', 'sign', 'hanging', 'planter',
  'lamp', 'mat', 'crate', 'chalk', 'flowers',
]

function saved(page: Page) {
  return expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
}

async function enterAfterSwitch(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: '回到套装' }).click()
  await page.getByRole('link', { name, exact: true }).click()
  await page.getByRole('button', { name: action, exact: true }).click()
}

async function measureAgainstReference(page: Page) {
  return page.locator('#actual-work').evaluate(async (work: HTMLCanvasElement) => {
    const reference = new Image()
    reference.src = './flower-stall/reference.webp'
    await reference.decode()
    const canvas = document.createElement('canvas')
    canvas.width = work.width
    canvas.height = work.height
    const context = canvas.getContext('2d')!
    context.drawImage(reference, 0, 0)
    const expected = context.getImageData(0, 0, work.width, work.height).data
    const actual = work.getContext('2d')!.getImageData(0, 0, work.width, work.height).data
    let difference = 0
    let outliers = 0
    for (let i = 0; i < actual.length; i++) {
      const error = Math.abs(actual[i] - expected[i])
      difference += error
      if (error > 8) outliers++
    }
    return { mean: difference / actual.length, outliers }
  })
}

test('从花架或地面起手，逐层拖贴到完成图', async ({ page, isMobile }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./')
  await page.getByRole('link', { name: flower.name }).click()
  const game = new Player(page, isMobile, flower)
  await game.start({ navigate: false })

  const first = isMobile ? major : ground
  if (!isMobile) {
    await game.place('watering', { local: [95, 32] })
    await game.count(1)
  }
  await game.place('primrose')
  await expect(page.locator('#board-feedback-title')).toHaveText('先贴阶梯木花架')
  await page.getByRole('button', { name: '放回贴纸页' }).click()
  if (isMobile) {
    await game.place('bucket')
    await expect(page.locator('#board-feedback-title')).toHaveText('先贴斜停的木花车')
    await page.getByRole('button', { name: '放回贴纸页' }).click()
  }
  const place = async (id: string, count: number) => {
    await game.place(id, id === 'watering' ? { local: [95, 32] } : {})
    if (count < flower.pieces.length) await game.count(count)
  }
  const begin = isMobile ? 0 : 1
  for (let i = begin; i < first.length; i++) await place(first[i], i + 1)
  const capture = isMobile && process.env.VISUAL_CAPTURE
  if (capture) {
    await mkdir('art-check/review', { recursive: true })
    await page.waitForTimeout(180)
    await page.locator('#board-window').screenshot({ path: 'art-check/review/flower-large-only.png' })
  }
  if (!isMobile) for (const [i, id] of major.entries()) await place(id, ground.length + i + 1)

  await game.place('spill')
  await expect(page.locator('#board-feedback-title')).toHaveText('先贴车上的锌花桶')
  await page.getByRole('button', { name: '放回贴纸页' }).click()
  let count = isMobile ? major.length : ground.length + major.length
  for (const id of [...arrangements, ...(isMobile ? ground : [])]) await place(id, ++count)
  await expect(page.getByRole('heading', { name: '雨后的花摊摆好了' })).toBeVisible()
  expect(count).toBe(flower.pieces.length)
  const comparison = await measureAgainstReference(page)
  expect(comparison.mean).toBeLessThan(.1)
  expect(comparison.outliers).toBeLessThan(80)
  await info.attach('reference-match', { body: JSON.stringify(comparison), contentType: 'application/json' })
  if (capture) {
    await page.getByRole('button', { name: '继续调整' }).click()
    await game.count(flower.pieces.length)
    await page.locator('#board-window').screenshot({ path: 'art-check/review/flower-complete.png' })
    await page.getByRole('button', { name: '查看已完成作品' }).click()
  }
  await saved(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: flower.name })).toBeVisible()
  await page.getByRole('button', { name: '查看作品' }).click()
  await page.getByRole('button', { name: '收进贴纸册' }).click()
  await saved(page)
  await expect(page.getByRole('img', { name: `用已贴零件合成的作品：${flower.name}` })).toBeVisible()
  expect(errors).toEqual([])
})

test('切换两套后刷新，各自续玩、撤销及收藏', async ({ page, isMobile }) => {
  test.setTimeout(100_000)
  const bakery = new Player(page, isMobile)
  await bakery.start()
  await bakery.place('window')
  await bakery.place('counter')
  await bakery.count(2)
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  await saved(page)

  await page.getByRole('button', { name: '回到套装' }).click()
  await page.getByRole('link', { name: flower.name }).click()
  const game = new Player(page, isMobile, flower)
  await game.start({ navigate: false })
  await game.place('rack')
  await game.place('primrose')
  await game.place('cart')
  await game.count(3)
  await saved(page)

  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.count(3)
  await expect(page.locator('#page-number')).toHaveText('1 / 2')
  await page.getByRole('button', { name: '撤销' }).click()
  await game.count(2)
  await expect(page.locator('#work-note')).toHaveText('已撤销上一次落贴或揭回。')
  await enterAfterSwitch(page, '街角面包店', '继续贴')
  await bakery.count(2)
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  await page.getByRole('button', { name: '撤销' }).click()
  await bakery.count(1)
  await bakery.place('counter')
  await bakery.count(2)
  await saved(page)
  await enterAfterSwitch(page, flower.name, '继续贴')
  await game.count(2)
  await expect(page.locator('#page-number')).toHaveText('1 / 2')

  for (const id of [...major.slice(1), ...arrangements.slice(1), ...ground]) await game.place(id)
  await expect(page.getByRole('heading', { name: '雨后的花摊摆好了' })).toBeVisible()
  await page.getByRole('button', { name: '收进贴纸册' }).click()
  await saved(page)
  await expect(page.locator('.album canvas')).toHaveCount(1)
  await page.getByRole('button', { name: '套装', exact: true }).click()
  await page.getByRole('link', { name: '街角面包店', exact: true }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await bakery.count(2)
  if (!isMobile) {
    for (const id of bakeryRemainder) await bakery.place(id)
    await expect(page.getByRole('heading', { name: '面包店开张了' })).toBeVisible()
    await page.getByRole('button', { name: '收进贴纸册' }).click()
    await saved(page)
    await page.reload()
    await page.getByRole('button', { name: '贴纸册', exact: true }).click()
    const prints = page.locator('.album canvas')
    await expect(prints).toHaveCount(2)
    await expect.poll(() => prints.evaluateAll(canvases => canvases.map(canvas =>
      (canvas as HTMLCanvasElement).getContext('2d')!.getImageData(400, 400, 1, 1).data[3]))).toEqual([255, 255])
  }
})
