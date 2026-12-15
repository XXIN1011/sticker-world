import { expect, test } from '@playwright/test'
import flower from '../.kit-cache/flower-secrets-hd/scene.json' with { type: 'json' }
import { Player } from './player'
import { arrangeSection, focus, position } from '../src/engine/camera/layout'
import { sectionBounds } from '../src/engine/camera/sections'
import { fit, forward, point, add } from '../src/engine/core/rules'

test('花房 · 桌面整页和手机分区镜头下逐片完成、恢复、收藏', async ({page,isMobile}) => {
  test.setTimeout(360000)
  const errors: string[] = []
  page.on('pageerror',e => errors.push(e.message))
  page.on('response',r => { if (r.status() >= 400) errors.push(r.url()) })
  const game = new Player(page,isMobile,flower)
  await page.goto('./?kit=flower-secrets-hd')
  await game.start({navigate:false,whole:false})
  const saved = () => expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await expect(page.locator('#sections')).toHaveText(isMobile ? '整页' : '分区放大')
  const groups = flower.pages.flatMap((_,i) => flower.regions
    .map(region => ({region,items:flower.pieces.filter(p=>p.page===i && p.region===region.id)}))
    .filter(g=>g.items.length))
  const placed = new Set<string>()
  const todo = [...flower.pieces]
  let current = 0
  while (todo.length) {
    const next = todo.findIndex(p => p.requires.every(id => placed.has(id)))
    expect(next).toBeGreaterThanOrEqual(0)
    const piece = todo.splice(next,1)[0]
    const index = isMobile ? groups.findIndex(g=>g.items.includes(piece)) : piece.page
    if (index !== current) {
      await page.locator('#sheet-select').selectOption(String(index))
      await expect(page.locator('#page-number')).toHaveText((index+1)+' / '+(isMobile ? groups.length : flower.pages.length))
      current = index
    }
    let from = await game.sheet(piece), to = await game.board(piece)
    if (isMobile) {
      const {region,items} = groups[index]
      const rect = (await page.locator('#board-window').boundingBox())!
      const paper = (await page.locator('#sheet-window').boundingBox())!
      const entry = arrangeSection(items,paper).find(item=>item.piece===piece)!
      from = forward(point(piece.pick),{...entry.top,scale:entry.scale})
      const home = fit(rect,flower.width,flower.height)
      const bounds = sectionBounds(region.bounds,flower.pieces.filter(p=>p.region===region.id))
      const camera = focus(bounds,rect,home,16)
      const {board} = position({...flower,groupedSheets:true},rect,camera.zoom,camera.center,
        {x:flower.width/2,y:flower.height/2},home)
      to = forward(add(point(piece.target),point(piece.pick)),board)
      expect(to.x,piece.id).toBeGreaterThan(rect.x)
      expect(to.x,piece.id).toBeLessThan(rect.x+rect.width)
      to.y += 29
    }
    await game.drag(from,to)
    placed.add(piece.id)
    if (todo.length) await expect(page.locator('#count'),piece.id).toHaveText(placed.size+' / 305')
    if (placed.size === 1) {
      await page.locator('#undo').click()
      await game.count(0)
      await game.drag(from,to)
      await game.count(1)
      await saved()
      await page.reload()
      await game.start({navigate:false,label:'继续贴',whole:false})
      await game.count(1)
    }
  }
  await expect(page.locator('#actual-work')).toBeVisible()
  await page.locator('#collect').click()
  await saved()
  await expect.poll(() => page.evaluate(()=>new Promise<boolean>(resolve=>{
    const db = indexedDB.open('sticker-atelier')
    db.onsuccess=()=>{
      const request=db.result.transaction('works').objectStore('works').get('@preview:flower-secrets-hd:1')
      request.onsuccess=()=>resolve(request.result?.blob instanceof Blob)
      db.result.close()
    }
  }))).toBe(true)
  await page.reload()
  await page.locator('#album').click()
  await expect(page.locator('#actual-work')).toHaveAttribute('src',/^blob:/)
  expect(errors).toEqual([])
})
