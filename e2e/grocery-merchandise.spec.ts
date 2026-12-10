import { mkdir } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import grocery from '../src/grocery/scene.json' with {type:'json'}
import { GroceryPlayer, groceryItem } from './grocery-player'

const delivery = ['delivery-box', 'delivery-bottles', 'delivery-flap', 'delivery-note']
const output = 'art-check/grocery/reference-rework'

async function captureBoard(page: Page, name: string) {
  if (!process.env.VISUAL_CAPTURE) return
  await mkdir(output, { recursive: true })
  await page.waitForTimeout(170)
  await page.locator('#board-window').screenshot({ path: `${output}/${name}.png` })
}

test('手机竖屏从空木筐叠贴到夹牌，并在门边逐层开箱', async ({page, isMobile}) => {
  test.skip(!isMobile, '使用实际触屏事件拍摄叠贴过程')
  test.setTimeout(95_000)
  const game = new GroceryPlayer(page, true)
  await game.start()
  await game.go(7)
  const camera = await game.camera()

  await game.land('island-crate-1', camera)
  await game.gestures.count(1)
  await captureBoard(page, 'step-1-empty-crate')

  await game.land('offer-1', camera)
  await expect(page.locator('#board-feedback-title')).toHaveText('先贴折角露出来的牛皮纸衬')
  await page.getByRole('button', { name: '放回贴纸页' }).tap()
  await game.land('offer-12', camera)
  await game.land('offer-1', camera)
  await game.gestures.count(3)
  await captureBoard(page, 'step-2-liner-and-fruit')

  await game.land('offer-4', camera)
  await game.gestures.count(4)
  const wrong = {x:29,y:17}
  await game.land('offer-15', camera, wrong)
  await expect(page.locator('#board-feedback-title')).toHaveText('位置还没对上')
  await game.gestures.count(4)
  const target = await game.destination(groceryItem('offer-15'), camera)
  await game.gestures.drag({x:target.x+wrong.x,y:target.y+wrong.y-29},target)
  await game.gestures.count(5)
  await captureBoard(page, 'step-3-front-fruit-and-price')

  await page.locator('#undo').tap()
  await game.gestures.count(4)
  await game.saved()
  await page.reload()
  await page.getByRole('button', {name:'继续贴'}).tap()
  await expect(page.locator('#region-select')).toHaveValue('island')
  await expect(page.locator('#sheet-select')).toHaveValue('7')
  await game.gestures.count(4)
  expect(await game.camera()).toEqual(camera)
  await game.land('offer-15',camera)
  await game.gestures.count(5)

  await game.go(11)
  const stock = await game.camera()
  for (const [i,id] of delivery.entries()) {
    await game.land(id, stock)
    await game.gestures.count(6+i)
  }
  await game.land('delivery-marker', stock)
  await game.gestures.count(10)
  await captureBoard(page, 'stock-live-open-box')
})

test('第 1 版苹果篮续贴时带入纸衬，撤销和再保存使用当前版', async ({page,isMobile}) => {
  test.skip(isMobile,'用桌面验证原版存档与新版存档的切换')
  await page.goto('./?kit=grocery')
  await expect(page.getByRole('button',{name:'开始贴'})).toBeEnabled()
  await page.evaluate(() => new Promise<void>((resolve,reject) => {
    const open = indexedDB.open('sticker-atelier',1)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('works','readwrite')
      const placed=['front-counter','island-crate-1','offer-1']
      const progress={placed,history:placed.map(id=>({id,kind:'place'})),page:7,completedAt:null,collectedAt:null,
        updatedAt:31,camera:{x:1077,y:1019,scale:4.2,region:'island'}}
      tx.objectStore('works').put({revision:3,progress},'grocery:1')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }))
  await page.reload()
  await expect(page.locator('.resume-text')).toHaveText(`已贴 4 / ${grocery.pieces.length} 片`)
  await page.getByRole('button',{name:'继续贴'}).click()
  const game=new GroceryPlayer(page,false)
  await game.gestures.count(4)
  await expect(page.locator('#region-select')).toHaveValue('island')
  await expect(page.locator('#sheet-select')).toHaveValue('7')
  await page.locator('#undo').click()
  await game.gestures.count(3)
  await game.saved()
  await page.reload()
  await page.getByRole('button',{name:'继续贴'}).click()
  await game.gestures.count(3)
  await game.land('offer-1',await game.camera())
  await game.gestures.count(4)
  await game.saved()
})

test('第 2 版收银进度在新版保留页码和倍率，并移到重画后的区域', async ({page,isMobile}) => {
  test.skip(isMobile,'使用桌面核对两代存档和新版落点')
  await page.goto('./?kit=grocery')
  await expect(page.getByRole('button',{name:'开始贴'})).toBeEnabled()
  await page.evaluate(() => new Promise<void>((resolve,reject) => {
    const open=indexedDB.open('sticker-atelier',1)
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      const tx=db.transaction('works','readwrite')
      tx.objectStore('works').put({revision:2,progress:{
        placed:['front-counter'],history:[{id:'front-counter',kind:'place'}],
        page:9,completedAt:null,collectedAt:null,updatedAt:29,
        camera:{x:1760,y:1150,scale:4.2,region:'counter'},
      }},'grocery:2')
      tx.oncomplete=()=>{db.close();resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }))
  await page.reload()
  await page.getByRole('button',{name:'继续贴'}).click()
  const game=new GroceryPlayer(page,false)
  await game.gestures.count(1)
  await expect(page.locator('#sheet-select')).toHaveValue('9')
  await expect(page.locator('#region-select')).toHaveValue('counter')
  await expect(page.locator('#zoom-reset')).toHaveText('420%')
  const bounds=grocery.regions.find(region=>region.id==='counter')!.bounds
  const camera={x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2,scale:4.2}
  await game.land('cash-b-0',camera)
  await game.gestures.count(2)
  await game.saved()
  await page.reload()
  await page.getByRole('button',{name:'继续贴'}).click()
  await game.gestures.count(2)
})
