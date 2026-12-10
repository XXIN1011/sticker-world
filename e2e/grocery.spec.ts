import { mkdir, writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import grocery from '../src/grocery/scene.json' with { type: 'json' }
import flower from '../src/flower-stall/scene.json' with { type: 'json' }
import { GroceryPlayer, groceryItem } from './grocery-player'
import { Player } from './player'

const saved = (page: Page) => expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
const capture = 'art-check/grocery'

test('杂货铺从第九页起手，揭取全部货物和人物，刷新后完成、收藏和重贴', async ({ page, isMobile }, info) => {
  test.skip(isMobile, '完整拖贴在桌面运行，竖屏覆盖边缘、小件和叠贴')
  test.setTimeout(210_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const game = new GroceryPlayer(page, false)
  await game.start()
  await game.go(8)
  let camera = await game.camera()
  await game.land('front-counter', camera)
  await game.gestures.count(1)
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await game.gestures.count(1)
  await expect(page.locator('#sheet-select')).toHaveValue('8')
  await expect(page.locator('#region-select')).toHaveValue('counter')
  expect(await game.camera()).toEqual(camera)

  const placed = new Set(['front-counter'])
  for (const [index] of grocery.pages.entries()) {
    await game.go(index)
    camera = await game.camera()
    const here = grocery.pieces.filter(piece => piece.page === index)
    // Planning uses the public piece catalogue. Each action still begins on its
    // visible sheet and must succeed through the same input and snap as a player.
    while (here.some(piece => !placed.has(piece.id))) {
      const piece = here.find(item => !placed.has(item.id) && item.requires.every(id => placed.has(id)))
      expect(piece, `第 ${index + 1} 页有无法落贴的部件`).toBeDefined()
      await game.land(piece!.id, camera)
      placed.add(piece!.id)
      if (placed.size < grocery.pieces.length) {
        await expect(page.locator('#count'), piece!.id).toHaveText(`${placed.size} / ${grocery.pieces.length}`)
      }
    }
  }
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '查看作品' }).click()
  await expect(page.getByRole('heading', { name: '周末的新货全上架了' })).toBeVisible()
  const meanError = await page.locator('#actual-work').evaluate(async (work: HTMLCanvasElement) => {
    const image = new Image()
    image.src = './grocery/reference.webp'
    await image.decode()
    const target = document.createElement('canvas')
    target.width = work.width
    target.height = work.height
    const ctx = target.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const expected = ctx.getImageData(0, 0, work.width, work.height).data
    const actual = work.getContext('2d')!.getImageData(0, 0, work.width, work.height).data
    let error = 0
    for (let i = 0; i < expected.length; i++) error += Math.abs(expected[i] - actual[i])
    return error / expected.length
  })
  expect(meanError).toBeLessThan(.16)
  if (process.env.VISUAL_CAPTURE && process.env.GROCERY_PROOF) {
    const directory = capture + '/reference-rework'
    await mkdir(directory, { recursive: true })
    const image = await page.locator('#actual-work').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL('image/webp', .97).split(',')[1])
    await writeFile(directory + '/02-after-game.webp', Buffer.from(image, 'base64'))
  }
  await info.attach('grocery-final-reference', { body: JSON.stringify({ placed: placed.size, meanError }), contentType: 'application/json' })
  await page.getByRole('button', { name: '收进贴纸册' }).click()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '贴纸册', exact: true }).click()
  await expect(page.getByRole('img', { name: '用已贴零件合成的作品：' + grocery.name })).toHaveCount(1)
  await expect.poll(() => page.locator('#actual-work').evaluate((canvas: HTMLCanvasElement) =>
    canvas.getContext('2d')!.getImageData(300, 300, 1, 1).data[3])).toBe(255)
  await page.locator('#back').click()
  await page.getByRole('button', { name: '查看作品' }).click()
  await page.getByRole('button', { name: '重新贴', exact: true }).click()
  await page.getByRole('button', { name: '清空并重新贴' }).click()
  await game.gestures.count(0)
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '贴纸册', exact: true }).click()
  await expect(page.getByText('贴好一整套，再把它收进这里。')).toBeVisible()
  expect(errors).toEqual([])
})

test('手机竖屏从冷柜开始，检查四角、密集页、极小件、玻璃和参考图往返', async ({ page, isMobile }) => {
  test.skip(!isMobile, '使用 Chromium 的实际触屏事件')
  test.setTimeout(145_000)
  const requested = new Set<string>()
  page.on('response', response => { if (response.ok()) requested.add(new URL(response.url()).pathname) })
  const game = new GroceryPlayer(page, true)
  await game.start()
  expect([...requested].filter(file => /\/grocery\/sheet-/.test(file)).every(file =>
    /sheet-(street|candy-a)\.webp$/.test(file))).toBe(true)
  const board = page.locator('#board-window')
  for (const [dx, dy] of [[1,1],[-1,1],[1,-1],[-1,-1]]) {
    await page.locator('#zoom-reset').click()
    for (let i=0;i<5;i++) await page.locator('#zoom-in').click()
    const view = (await board.boundingBox())!
    const mid = {x:view.x+view.width*.5,y:view.y+view.height*.5}
    for (let n=0;n<5;n++) await game.gestures.drag(
      {x:mid.x-dx*view.width*.38,y:mid.y-dy*view.height*.38},
      {x:mid.x+dx*view.width*.38,y:mid.y+dy*view.height*.38},
    )
    const camera = await game.camera()
    const corner = {x:dx>0 ? 2 : grocery.width-2, y:dy>0 ? 2 : grocery.height-2}
    const point = await game.screen(corner,camera)
    expect(point.x).toBeGreaterThan(view.x+21)
    expect(point.x).toBeLessThan(view.x+view.width-21)
    expect(point.y).toBeGreaterThan(view.y+21)
    expect(point.y).toBeLessThan(view.y+view.height-21)
  }

  const density = grocery.pages.map((_, index) => grocery.pieces.filter(piece => piece.page === index).length)
  const densePage = density.indexOf(Math.max(...density))
  await game.go(densePage)
  if (process.env.VISUAL_CAPTURE) {
    await mkdir(capture, { recursive: true })
    await page.screenshot({ path: capture + '/mobile-dense-sheet.png' })
  }

  // Looking ahead in the packet leaves progress empty and the camera goes
  // directly to the case when its sheet is selected.
  await game.go(4)
  let camera = await game.camera()
  const shell = groceryItem('fridge-shell')
  const bad = {x:38,y:-24}
  await game.land(shell.id, camera, bad)
  await expect(page.locator('#board-feedback-title')).toHaveText('位置还没对上')
  const target = await game.destination(shell,camera)
  await game.gestures.drag({ x: target.x + bad.x, y: target.y + bad.y - 29 },target)
  await game.gestures.count(1)
  const ingredients = grocery.pieces.filter(piece => piece.page === 4 && piece.id !== shell.id)
  let count = 1
  for (const piece of ingredients) {
    await game.land(piece.id,camera)
    await game.gestures.count(++count)
  }
  await game.go(5)
  expect(await game.camera()).toEqual(camera)
  const noDoorYet = 'fridge-door-left'
  await game.land(noDoorYet,camera)
  await expect(page.locator('#board-feedback-title')).toContainText('先贴')
  await page.getByRole('button', { name: '放回贴纸页' }).click()
  for (const piece of grocery.pieces.filter(piece => piece.page === 5)) {
    await game.land(piece.id,camera)
    await game.gestures.count(++count)
  }
  if (process.env.VISUAL_CAPTURE) {
    await page.screenshot({ path: capture + '/mobile-glass.png' })
  }
  await page.locator('#zoom-in').click()
  camera=await game.camera()
  const zoom=await page.locator('#zoom-reset').innerText()
  await page.getByRole('button', { name: '查看成品' }).click()
  await page.getByRole('button', { name: '当前区域' }).click()
  await expect(page.locator('#reference-scroll img')).toHaveAttribute('src',/grocery\/reference\.webp$/)
  await page.getByRole('button', { name: '关闭成品参考' }).click()
  await expect(page.locator('#zoom-reset')).toHaveText(zoom)
  await expect(page.locator('#sheet-select')).toHaveValue('5')
  await expect(page.locator('#region-select')).toHaveValue('cold')
  expect(await game.camera()).toEqual(camera)

  const small = [...grocery.pieces].sort((a,b)=>a.width*a.height-b.width*b.height).slice(0,10)
  const placed = new Set(grocery.pieces.filter(piece => piece.region === 'cold').map(piece => piece.id))
  async function placeWithSupport(id: string) {
    if (placed.has(id)) return
    const piece = groceryItem(id)
    for (const dependency of piece.requires) await placeWithSupport(dependency)
    await game.go(piece.page)
    await game.land(id,await game.camera())
    placed.add(id)
    await game.gestures.count(++count)
  }
  for (const piece of small) await placeWithSupport(piece.id)
  await saved(page)
})

test('三套切换、刷新和撤销分别保留原存档', async ({ page, isMobile }) => {
  test.skip(isMobile, '三个存档键在桌面验证')
  const bakery = new Player(page, false)
  await bakery.start()
  await bakery.place('window')
  await bakery.count(1)
  await page.locator('#next').click()
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  await saved(page)
  await page.locator('#back').click()

  await page.getByRole('link', { name: flower.name }).click()
  const stall = new Player(page, false, flower)
  await stall.start({ navigate: false })
  await stall.place('rack')
  await stall.place('primrose')
  await stall.count(2)
  await saved(page)
  await page.locator('#back').click()

  await page.getByRole('link', { name: grocery.name }).click()
  const groceryGame = new GroceryPlayer(page, false)
  await groceryGame.gestures.start({ navigate: false })
  await groceryGame.go(8)
  await groceryGame.land('front-counter',await groceryGame.camera())
  await groceryGame.gestures.count(1)
  await page.locator('#zoom-in').click()
  const zoom = await page.locator('#zoom-reset').innerText()
  const camera = await groceryGame.camera()

  await page.reload()
  await page.getByRole('button', { name: '继续贴' }).click()
  await groceryGame.gestures.count(1)
  await expect(page.locator('#zoom-reset')).toHaveText(zoom)
  await expect(page.locator('#sheet-select')).toHaveValue('8')
  expect(await groceryGame.camera()).toEqual(camera)
  await page.locator('#back').click()
  await page.getByRole('link', { name: '街角面包店' }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await bakery.count(1)
  await expect(page.locator('#page-number')).toHaveText('2 / 2')
  await page.locator('#back').click()
  await page.getByRole('link', { name: flower.name }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await stall.count(2)
  await page.locator('#undo').click()
  await stall.count(1)
  await saved(page)
  await page.locator('#back').click()
  await page.getByRole('link', { name: grocery.name }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await groceryGame.gestures.count(1)
  await expect(page.locator('#sheet-select')).toHaveValue('8')
  await page.locator('#back').click()
  await page.getByRole('button', { name: '重新贴', exact: true }).click()
  await page.getByRole('button', { name: '清空并重新贴' }).click()
  await groceryGame.gestures.count(0)
  await saved(page)
  await page.reload()
  await page.getByRole('link', { name: '街角面包店' }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await bakery.count(1)
  await page.locator('#back').click()
  await page.getByRole('link', { name: flower.name }).click()
  await page.getByRole('button', { name: '继续贴' }).click()
  await stall.count(1)
})

test('四位人物与橘子箱可分开揭贴，并能清空旧版续玩的进度', async ({ page, isMobile }) => {
  test.setTimeout(85_000)
  await page.goto('./?kit=grocery')
  await expect(page.getByRole('button', { name: '开始贴' })).toBeEnabled()
  await page.evaluate(() => new Promise<void>((resolve,reject) => {
    const open = indexedDB.open('sticker-atelier', 1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const tx = open.result.transaction('works', 'readwrite')
      tx.objectStore('works').put({ revision: 1, progress: {
        placed: ['front-counter'], history: [{ id: 'front-counter', kind: 'place' }],
        page: 8, updatedAt: 10, completedAt: null, collectedAt: null,
      } }, 'grocery:3')
      tx.oncomplete = () => { open.result.close(); resolve() }
      tx.onabort = () => reject(tx.error)
    }
  }))
  await page.reload()
  const game = new GroceryPlayer(page, isMobile)
  await game.gestures.start({ navigate: false, label: '继续贴' })
  await game.gestures.count(1)
  const members = grocery.pieces.filter(piece => piece.id.startsWith('person-'))
  let count = 1
  for (const piece of members) {
    await game.go(piece.page)
    await game.land(piece.id, await game.camera())
    await game.gestures.count(++count)
  }
  const person = groceryItem('person-loader')
  const camera = await game.camera()
  const from = await game.screen({ x: person.target[0] + person.pick[0], y: person.target[1] + person.pick[1] }, camera)
  await game.gestures.drag(from, await game.gestures.sheet(person))
  await game.gestures.count(count - 1)
  await game.land(person.id, camera)
  await game.gestures.count(count)

  await page.getByRole('button', { name: '重新贴', exact: true }).click()
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await game.gestures.count(count)
  await page.getByRole('button', { name: '重新贴', exact: true }).click()
  await page.getByRole('button', { name: '清空并重新贴' }).click()
  await game.gestures.count(0)
  await expect(page.locator('#sheet-select')).toHaveValue('0')
  await expect(page.locator('#region-select')).toHaveValue('')
  await expect(page.locator('#zoom-reset')).toHaveText('100%')
  await expect(page.locator('#undo')).toBeDisabled()
  await saved(page)
  await page.reload()
  await page.getByRole('button', { name: '开始贴' }).click()
  await game.gestures.count(0)
  await game.go(person.page)
  await game.land(person.id, await game.camera())
  await game.gestures.count(1)
})
