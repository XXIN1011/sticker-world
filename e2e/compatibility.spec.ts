import { expect, test } from '@playwright/test'
import { Player } from './player'

test('两标签页并发写入明确提示冲突，保留首次保存', async ({ page, context, isMobile }) => {
  const other = await context.newPage()
  const a = new Player(page,isMobile), b = new Player(other,isMobile)
  await a.start()
  if (isMobile) await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await b.start()
  await a.place('p1-93')
  await expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  await b.place('p1-25')
  await expect(other.locator('#save-status')).toContainText('另一标签页已更新')
  await expect(other.locator('#save-copy')).toBeVisible()
  const download = other.waitForEvent('download')
  await other.locator('#save-copy').click()
  expect((await download).suggestedFilename()).toBe('picnic-progress.json')
  other.once('dialog', dialog=>void dialog.accept())
  await other.locator('#retry-save').click()
  await expect(other.locator('#start')).toBeEnabled()
  await b.start({ navigate:false,label:'继续贴' })
  await b.place('p1-104')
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
  await page.route('**/picnic/base.webp',async route => { await wait; await route.continue() })
  const pending = page.waitForRequest('**/picnic/base.webp')
  await page.locator('#start').click()
  await pending
  await page.locator('a[href="?kit=tide-town"]').click()
  release()
  await page.route('**/__kits/tide-town/sheet-cove-0-0.webp',route=>route.abort(),{times:1})
  await page.locator('#start').click()
  await expect(page.locator('#load-message')).toContainText('加载失败')
  await page.locator('#start').click()
  await expect(page.locator('#count')).toHaveText('0 / 200')
})

test('密集套装记住整页偏好，稀疏套装默认不放大', async ({page,isMobile}) => {
  await page.setViewportSize({width:320,height:568})
  await page.goto('./?kit=flower-secrets-hd')
  await page.click('#start')
  await expect(page.locator('#sections')).toHaveText(isMobile ? '整页' : '分区放大')
  if (isMobile) {
    await expect(page.locator('#remaining')).toHaveText('本组余 6 片')
    await page.click('#sections')
    await expect(page.locator('#save-status')).toHaveAttribute('data-status','saved')
    await page.reload()
    await page.click('#start')
    await expect(page.locator('#sections')).toHaveText('分区放大')
  }
  await expect(page.locator('#remaining')).toHaveText('本页余 136 片')
  await page.goto('./?kit=tide-town')
  await page.click('#start')
  await expect(page.locator('#sections')).toHaveText('分区放大')
  await expect(page.locator('#remaining')).toHaveText('本页余 9 片')
})

test('迁移失败时不允许落盘，重试保留旧版本并恢复新进度', async ({page}) => {
  await page.goto('./')
  await expect(page.locator('#start')).toBeEnabled()
  const result = await page.evaluate(async ()=>{
    const path = '/src/app/session.ts'
    const { Session } = await import(path)
    const saved = {placed:['a'],history:[{kind:'place',id:'a'}],page:0,updatedAt:2}
    const db = await new Promise<IDBDatabase>(resolve=>{
      const req=indexedDB.open('sticker-atelier')
      req.onsuccess=()=>resolve(req.result)
    })
    await new Promise<void>(resolve=>{
      const tx=db.transaction('works','readwrite')
      tx.objectStore('works').put({revision:2,progress:saved},'upgrade:1')
      tx.oncomplete=()=>resolve()
    })
    let broken=true
    const piece={id:'a',requires:[]}
    const session=new Session({id:'upgrade',version:2,open:async()=>({
      upgrades:[{fromVersion:1,migrate:(raw:unknown)=>{if(broken) throw Error('migration failed');return raw}}],
      pieces:[piece],layers:[piece],byId:new Map([['a',piece]]),pages:[{}],
    })},()=>{})
    await session.read()
    const status=session.saves.status
    session.restart()
    session.saves.enqueue(saved)
    await session.saves.retryWrite()
    broken=false
    await session.read()
    const keys=await new Promise<IDBValidKey[]>(resolve=>{
      const req=db.transaction('works').objectStore('works').getAllKeys()
      req.onsuccess=()=>resolve(req.result)
    })
    db.close()
    return {status,placed:session.progress.placed,keys}
  })
  expect(result).toEqual({status:'read-error',placed:['a'],keys:['upgrade:1']})
})
