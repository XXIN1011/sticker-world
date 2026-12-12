import { expect, test } from '@playwright/test'
import { Player } from './player'
import service from '../src/service/scene.json' with { type: 'json' }

for (const version of [1, 2]) test('乐意效劳旧键 v' + version + ' 补前置、定位、清空旧撤销并防止重开复活', async ({ page }) => {
  await page.goto('./?kit=service')
  await expect(page.locator('#start')).toBeEnabled()
  await page.evaluate(version => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('sticker-atelier', 1)
    open.onsuccess = () => {
      const tx = open.result.transaction('works', 'readwrite')
      tx.objectStore('works').put({ revision: 7, progress: {
        placed: ['bank-16', 'bank-99'], history: [{ kind: 'place', id: 'bank-99' }],
        page: 1, camera: { region: 'bank', scale: 3, x: 80, y: 100 },
        completedAt: null, collectedAt: null, updatedAt: 90,
      } }, 'service:' + version)
      tx.oncomplete = () => { open.result.close(); resolve() }
      tx.onabort = () => reject(tx.error)
    }
    open.onerror = () => reject(open.error)
  }), version)
  await page.reload()
  await expect(page.locator('.resume-text')).toContainText('2 / 378')
  await page.locator('#start').click()
  await expect(page.locator('#page-number')).toHaveText('2 / 33')
  await expect(page.locator('#zoom-reset')).toHaveText('300%')
  await expect(page.locator('#region-select')).toHaveValue('bank')
  await expect(page.locator('#undo')).toBeDisabled()
  await page.locator('#zoom-in').click()
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  const result = await page.evaluate(() => new Promise<any>(resolve => {
    const open = indexedDB.open('sticker-atelier')
    open.onsuccess = () => {
      const req = open.result.transaction('works').objectStore('works').get('service:3')
      req.onsuccess = () => { resolve(req.result.progress); open.result.close() }
    }
  }))
  const {x,y,width,height} = service.regions[0].bounds
  expect(result.placed).toEqual(['bank-11','bank-16'])
  expect(result.history).toEqual([])
  expect(result.camera).toMatchObject({ x:x+width/2,y:y+height/2 })
  await page.locator('#restart-kit').click()
  await page.getByText('清空并重新贴').click()
  await expect(page.locator('#count')).toHaveText('0 / 378')
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await page.reload()
  await expect(page.locator('#start')).toBeEnabled()
  await expect(page.locator('#start')).toHaveText('开始贴')
})

test('两标签页并发写入明确提示冲突，保留首次保存', async ({ page, context, isMobile }) => {
  const other = await context.newPage()
  const a = new Player(page,isMobile), b = new Player(other,isMobile)
  await a.start()
  await b.start()
  await a.place('window')
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await b.place('counter')
  await expect(other.locator('#save-status')).toContainText('另一标签页已更新')
  await other.reload()
  await b.start({ navigate:false,label:'继续贴' })
  await b.place('curtain')
  await b.count(2)
})

test('空存档首页按需加载，快速切换时忽略过期请求，失败图集可重试', async ({ page }) => {
  const requested:string[] = []
  page.on('request',r=>requested.push(new URL(r.url()).pathname))
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled()
  expect(requested.filter(f=>/\/(scene|atlases)\.json/.test(f))).toEqual([])
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  await page.route('**/bakery/base.webp',async route => { await wait; await route.continue() })
  const pending = page.waitForRequest('**/bakery/base.webp')
  await page.locator('#start').click()
  await pending
  await page.locator('a[href="?kit=rain-flower-stall"]').click()
  release()
  await page.route('**/flower-stall/sheet-stand.webp',route=>route.abort(),{times:1})
  await page.locator('#start').click()
  await expect(page.locator('#load-message')).toContainText('加载失败')
  await page.locator('#start').click()
  await expect(page.locator('#count')).toHaveText('0 / 26')
})
