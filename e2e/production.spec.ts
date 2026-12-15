import { expect, test } from '@playwright/test'
import picnic from '../src/picnic/scene.json' with { type: 'json' }
import tide from '../.kit-cache/tide-town/scene.json' with { type: 'json' }
import flowerSecrets from '../.kit-cache/flower-secrets-hd/scene.json' with { type: 'json' }
import { Player } from './player'

test('生产构建在两层子路径能切换套装并加载所需素材，控制台无错误', async ({ page }, info) => {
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
  await page.goto('./')
  await expect(page.locator('#title')).toHaveAttribute('aria-label', picnic.name)
  for (const [scene, directory, piece, sheets] of [
    [picnic, 'picnic', 'p1-25', ['atlas-1.webp', 'atlas-2.webp']],
    [tide, '__kits/tide-town', 'bay-2-1', ['sheet-cove-0-0.webp', 'sheet-cove-1-0.webp']],
    [flowerSecrets, '__kits/flower-secrets-hd', 'f001', ['sheet-p01.webp', 'sheet-p02.webp']],
  ] as const) {
    await page.getByRole('link', { name: scene.name }).click()
    await expect(page.locator('#title')).toHaveAttribute('aria-label', scene.name)
    await page.locator('.print-aperture img').evaluate((img: HTMLImageElement) => img.decode())
    const game = new Player(page, false, scene)
    await game.start({ navigate: false })
    await game.place(piece)
    await game.count(1)
    await page.locator('#reference').click()
    await page.locator('#reference-in').click()
    await expect(page.locator('#reference-scroll img')).toHaveAttribute('src', new URL(directory + '/' + scene.reference, page.url()).href)
    await page.locator('#reference-scroll img').evaluate((img: HTMLImageElement) => img.decode())
    await page.locator('#reference-close').click()
    await page.locator('#next').click()
    await expect(page.locator('#page-number')).toHaveText('2 / ' + scene.pages.length)
    for (const file of [scene.cover, scene.base, scene.reference, ...sheets]) {
      expect(files.some(path => path.endsWith('/' + directory + '/' + file)), file).toBe(true)
    }
    await page.locator('#back').click()
  }
  expect(files.some(file => file.includes('/stickers/') || file.endsWith('/sheet-cove-12-1.webp'))).toBe(false)
  expect(files.every(file => file.startsWith('/sticker-demo/corner/'))).toBe(true)
  expect(errors).toEqual([])
  await info.attach('production-loaded-assets', { body: [...new Set(files)].join('\n'), contentType: 'text/plain' })
})
test('存档保护 · 场景导入失败只能重试读取，不能用空进度覆盖旧档', async ({page}) => {
  const game = new Player(page,false)
  await game.start()
  await game.place('p1-93')
  await game.place('p1-104')
  await game.count(2)
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  const record = () => page.evaluate(() => new Promise(resolve => {
    const db = indexedDB.open('sticker-atelier')
    db.onsuccess = () => {
      const req = db.result.transaction('works').objectStore('works').get('picnic:1')
      req.onsuccess = () => resolve(req.result)
      db.result.close()
    }
  }))
  const before = await record()
  await page.route('**/assets/scene-*.js',route=>route.abort(),{times:1})
  await page.reload()
  await expect(page.locator('#retry-save')).toHaveText('重试读取')
  await expect(page.locator('#start')).toBeDisabled()
  await page.locator('#retry-save').click()
  await expect(page.locator('#start')).toHaveText('继续贴')
  await page.reload()
  await game.start({navigate:false,label:'继续贴'})
  await game.count(2)
  expect(await record()).toEqual(before)
  await page.locator('#undo').click()
  await game.count(1)
})

test('存档保护 · 离线切换套装期间不能写入，联网后可恢复并撤销', async ({ page, context }) => {
  await page.goto('./?kit=tide-town')
  await expect(page.locator('#start')).toBeEnabled()
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const req = indexedDB.open('sticker-atelier')
    req.onsuccess = () => {
      const tx = req.result.transaction('works', 'readwrite')
      const placed = ['p1-93','p1-104']
      tx.objectStore('works').put({ revision: 2, progress: {
        placed, history: placed.map(id => ({ kind: 'place', id })), page: 0, updatedAt: 1,
      } }, 'picnic:1')
      tx.oncomplete = () => { req.result.close(); resolve() }
      tx.onabort = () => reject(tx.error)
    }
  }))
  await context.setOffline(true)
  try {
    await page.locator('a[href="?kit=picnic"]').click()
    await expect(page.locator('#save-status')).toHaveAttribute('data-status', 'read-error')
    await page.locator('#retry-save').click()
    await expect(page.locator('#save-status')).toHaveAttribute('data-status', 'read-error')
    await expect(page.locator('#start')).toBeDisabled()
  } finally {
    await context.setOffline(false)
  }
  await page.locator('#retry-save').click()
  await expect(page.locator('#start')).toHaveText('继续贴')
  await page.locator('#start').click()
  await expect(page.locator('#count')).toHaveText('2 / 293')
  await page.locator('#undo').click()
  await expect(page.locator('#count')).toHaveText('1 / 293')
})

test('存档保护 · 读取事务中止时禁止开局，重试后恢复', async ({page}) => {
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get
    IDBObjectStore.prototype.get = function(key) {
      const result = get.call(this,key)
      if (key === 'picnic:1') {
        IDBObjectStore.prototype.get = get
        result.addEventListener('success', () => this.transaction.abort())
      }
      return result
    }
  })
  await page.goto('./')
  await expect(page.locator('#save-status')).toHaveAttribute('data-status','read-error')
  await expect(page.locator('#start')).toBeDisabled()
  await page.locator('#retry-save').click()
  await expect(page.locator('#start')).toBeEnabled()
})

test('贴纸册只展示在册作品，已删除套装不再提供入口', async ({page}) => {
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled()
  const samples = [picnic,tide,flowerSecrets].map(s => ({id:s.id+':1',ids:s.pieces.map(p=>p.id)}))
  samples.push({id:'removed-fixture:1',ids:['old-piece']})
  await page.evaluate(data => new Promise<void>((resolve,reject)=>{
    const db = indexedDB.open('sticker-atelier')
    db.onsuccess = () => {
      const tx = db.result.transaction('works','readwrite')
      data.forEach(({id,ids},i)=>tx.objectStore('works').put({revision:1,
        progress:{placed:ids,history:[],page:0,updatedAt:1,completedAt:1,collectedAt:i+1}},id))
      tx.oncomplete=()=>{db.result.close(); resolve()}
      tx.onabort=()=>reject(tx.error)
    }
  }),samples)
  const urls:string[]=[]
  page.on('request', req=>urls.push(new URL(req.url()).pathname))
  await page.goto('./?kit=removed-fixture')
  await expect(page.locator('h1')).toHaveText('未找到这个套装')
  await expect(page.locator('#start, .archive-page img')).toHaveCount(0)
  await page.locator('#album').click()
  await expect(page.locator('.album-works img')).toHaveCount(3)
  await expect(page.locator('.album-works canvas')).toHaveCount(0)
  for(const img of await page.locator('.album-works img').all()){
    await img.scrollIntoViewIfNeeded()
    await expect(img).toHaveAttribute('src',/cover\.webp$/)
    await img.evaluate((el:HTMLImageElement)=>el.decode())
  }
  expect(urls.filter(u=>/\/(base\.|sheet-|paper-|atlas-|reference\.)/.test(u))).toEqual([])
  expect(urls.filter(u=>/\/scene-/.test(u)).length).toBeLessThanOrEqual(1)
  expect(urls.some(u=>u.includes('/archive/'))).toBe(false)
  const full = new URL('./__kits/flower-secrets-hd/' + flowerSecrets.reference, page.url())
  await page.locator('.album-works a').first().click()
  await expect(page).toHaveURL(full.href)
})

test('生产清单、目录与直达入口一致',async ({page,request})=>{
  const response=await request.get('./release.json')
  const plan=await response.json()
  await page.goto('./')
  expect(await page.locator('.kit-link').evaluateAll(links=>links.map(a=>a.getAttribute('href'))))
    .toEqual(plan.published.map((k:{id:string})=>'?kit='+k.id))
  for(const kit of plan.archived){
    await page.goto('./?kit='+kit.id)
    await expect(page.locator('h1')).toHaveText(kit.name)
    await expect(page.locator('.archive-page')).toContainText('已归档')
    await page.locator('.archive-page img').evaluate((img: HTMLImageElement) => img.decode())
    const full = await request.get('./archive/' + kit.id + '-reference.webp')
    expect(full.headers()['content-type']).toContain('image/webp')
  }
})
