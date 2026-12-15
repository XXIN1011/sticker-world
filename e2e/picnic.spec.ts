import { expect, test } from '@playwright/test'
import picnic from '../src/picnic/scene.json' with { type: 'json' }
import { Player } from './player'

test('野餐会 · 三张整页、分区取件、保存和成品', async ({ page, isMobile }) => {
  test.setTimeout(360_000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  const player = new Player(page, isMobile, picnic)
  const capture = async (name: string) => {
    if (process.env.VISUAL_CAPTURE) {
      await page.waitForTimeout(300)
      await page.screenshot({ path: 'art-check/picnic/' + (isMobile ? 'mobile-' : 'desktop-') + name + '.png', fullPage: true })
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./?kit=picnic')
  await page.locator('.inspect-print img').evaluate((img: HTMLImageElement) => img.decode())
  await capture('home')
  await page.locator('#reference').click()
  await page.locator('#reference-in').click()
  await expect(page.locator('#reference-zoom')).toHaveText('150%')
  await page.locator('#reference-close').click()
  await player.start({navigate:false,whole:false})
  await player.count(0)
  await capture('desk')
  if (isMobile) {
    await expect(page.locator('#region-select')).toHaveValue('tree')
    await expect(page.locator('#save-status')).toHaveAttribute('data-status','idle')
    await page.locator('#sections').click()
    await expect(page.locator('#sections')).toHaveText('分区放大')
  }
  await page.locator('#sections').click()
  await expect(page.locator('#region-select')).toHaveValue('tree')
  await capture('tree')
  const saved = () => expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await saved()
  await page.reload()
  await player.start({navigate:false,whole:false})
  await expect(page.locator('#region-select')).toHaveValue('tree')
  await expect(page.locator('#sections')).toHaveText('整页')

  // Drag the treehouse from a detail cell, using the same opaque grip as the full sheet.
  const items = picnic.pieces.filter(p => p.region === 'tree')
  const piece = items.find(p => p.name === '橡果树屋')!
  const box = (await page.locator('#sheet-window').boundingBox())!
  const board = (await page.locator('#board-window').boundingBox())!
  let cols=1, size=0
  for(let n=1;n<=items.length;n++) {
    const cell=Math.min(box.width/n,box.height/Math.ceil(items.length/n))
    if(cell>size){ cols=n; size=cell }
  }
  const cw=box.width/cols, ch=box.height/Math.ceil(items.length/cols)
  const scale=.88*Math.min(cw/piece.width,ch/piece.height)
  const i=items.indexOf(piece)
  const from={x:box.x+(i%cols+.5)*cw+(piece.pick[0]-piece.width/2)*scale,
    y:box.y+(Math.floor(i/cols)+.5)*ch+(piece.pick[1]-piece.height/2)*scale}
  const bounds=picnic.regions[0].bounds
  const z=.99*Math.min(board.width/bounds.width,board.height/bounds.height)
  const to={x:board.x+board.width/2+(piece.target[0]+piece.pick[0]-Math.min(picnic.width/2,board.width/(2*z)))*z,
    y:board.y+board.height/2+(piece.target[1]+piece.pick[1]-Math.min(picnic.height/2,board.height/(2*z)))*z+(isMobile?29:0)}
  await player.drag(from,to)
  await player.count(1)
  await page.locator('#undo').click()
  await player.count(0)
  await page.locator('#sections').click()
  await expect(page.locator('#page-number')).toHaveText('1 / 3')
  let count=0
  for (const [index] of picnic.pages.entries()) {
    await page.locator('#sheet-select').selectOption(String(index))
    await expect(page.locator('#page-number')).toHaveText((index+1)+' / 3')
    const list=picnic.pieces.filter(p=>p.page===index)
    for(const piece of list) {
      await player.drag(await player.sheet(piece),await player.board(piece))
      count++
      if(count < picnic.pieces.length) await expect(page.locator('#count'),piece.id+' '+piece.name).toHaveText(count+' / '+picnic.pieces.length)
    }
    if(index===0){
      await saved()
      await page.reload()
      await player.start({navigate:false,label:'继续贴'})
      await player.count(count)
    }
    await capture('page-'+(index+1))
  }
  await expect(page.locator('#actual-work')).toBeVisible()
  if(!isMobile){
    await capture('finished')
    await page.locator('#reference').click()
    await expect(page.locator('#reference-scroll img')).toHaveAttribute('src',/^blob:/)
    await page.locator('#reference-close').click()
    await page.locator('#collect').click()
    await saved()
    await page.reload()
    await page.locator('#start').click()
    await expect(page.locator('#actual-work')).toBeVisible()
  }
  expect(errors).toEqual([])
})
