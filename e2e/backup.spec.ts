import { expect, test, type Page } from '@playwright/test'
import fs from 'node:fs/promises'
import { Player } from './player'
import picnic from '../src/picnic/scene.json' with { type: 'json' }

const input = (page: Page, text: string) => page.locator('#backup-file').setInputFiles({
  buffer:Buffer.from(text),name:'save.json',mimeType:'application/json',
})
const snapshot = (page: Page) => page.evaluate(() => new Promise<any>((resolve,reject)=>{
  const req=indexedDB.open('sticker-atelier')
  req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('works')
    const read=tx.objectStore('works').get('picnic:1')
    tx.oncomplete=()=>{db.close();resolve(read.result)}
    tx.onabort=()=>reject(tx.error)
  }
}))

test('下载、预览、取消与恢复，同一备份可跨刷新继续撤销',async({page,isMobile})=>{
  const game = new Player(page,isMobile)
  await game.start()
  await game.place('p1-93')
  await game.count(1)
  await page.click('#back')
  await page.click('#backup')
  const download=page.waitForEvent('download')
  await page.click('#backup-export')
  const text=await fs.readFile(await (await download).path(),'utf8')
  await page.click('#backup-close')
  await game.start({navigate:false,label:'继续贴'})
  await game.place('p1-104')
  await game.count(2)
  await page.click('#back')
  await page.click('#backup')
  const before=await snapshot(page)
  await input(page,text.replace('p1-93','p1-39'))
  await expect(page.locator('#backup-preview')).toContainText('校验码不符')
  await expect(page.locator('#backup-apply')).toBeHidden()
  await input(page,text)
  await expect(page.locator('#backup-preview')).toContainText('已贴 1 / 293')
  await expect(page.locator('#backup-current')).toContainText('已贴 2 / 293')
  await page.click('#backup-close')
  expect(await snapshot(page)).toEqual(before)
  await page.click('#backup')
  await input(page,text)
  await page.click('#backup-apply')
  await expect(page.locator('.resume-text')).toContainText('已贴 1 / 293')
  expect((await snapshot(page)).revision).toBe(before.revision+1)
  await page.reload()
  await game.start({navigate:false,label:'继续贴'})
  await page.click('#undo')
  await game.count(0)
})

test('旧副本恢复遇到存储错误或另一标签页写入时不覆盖原件',async({page,context,isMobile})=>{
  const game=new Player(page,isMobile)
  await game.start()
  await game.place('p1-93')
  await game.count(1)
  await page.click('#back')
  await page.click('#backup')
  const before=await snapshot(page)
  const text=JSON.stringify({id:'picnic',version:1,progress:{...before.progress,history:[]}})
  await input(page,text)
  await expect(page.locator('#backup-preview')).toContainText('旧版副本')
  await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args){
      const request=original.apply(this,args)
      IDBObjectStore.prototype.put=original
      this.transaction.abort()
      return request
    }
  })
  await page.click('#backup-apply')
  await expect(page.locator('#backup-preview')).toContainText('原进度未改变')
  expect(await snapshot(page)).toEqual(before)
  await input(page,text)
  await expect(page.locator('#backup-apply')).toBeVisible()
  const other=await context.newPage()
  const next=new Player(other,isMobile)
  await next.start({label:'继续贴'})
  await next.place('p1-104')
  await next.count(2)
  await expect(other.locator('#save-status')).toHaveAttribute('data-status','saved')
  const updated=await snapshot(other)
  await page.click('#backup-apply')
  await expect(page.locator('#backup-preview')).toContainText('另一标签页')
  expect(await snapshot(page)).toEqual(updated)
})

test('迁移得到的起始快照在后续两次刷新后仍可撤销增量',async({page,isMobile})=>{
  await page.goto('./')
  await page.click('#backup')
  await input(page,JSON.stringify({id:'picnic',version:1,progress:{
    placed:['p1-93'],history:[],page:0,updatedAt:1,completedAt:null,collectedAt:null,fullSheet:true,
  }}))
  await page.click('#backup-apply')
  const game=new Player(page,isMobile)
  await game.start({navigate:false,label:'继续贴'})
  await game.place('p1-104')
  await game.count(2)
  await expect(page.locator('#save-status')).toHaveAttribute('data-status','saved')
  for(let i=0;i<2;i++){
    await page.reload()
    await game.start({navigate:false,label:'继续贴'})
    await game.count(2)
  }
  await page.click('#undo')
  await game.count(1)
  await expect(page.locator('#undo')).toBeDisabled()
  await expect(page.locator('#save-status')).toHaveAttribute('data-status','saved')
  expect((await snapshot(page)).progress.placed).toEqual(['p1-93'])
})

test('撤销揭回后贴纸册保留原收藏、完成时间及存档摘要',async({page})=>{
  const top=picnic.pieces.find(p=>!picnic.pieces.some(child=>child.requires.includes(p.id)))!
  const all=picnic.pieces.map(p=>p.id)
  await page.goto('./')
  await page.click('#backup')
  await input(page,JSON.stringify({id:'picnic',version:1,progress:{
    basePlaced:all,placed:all.filter(id=>id!==top.id),
    history:[{kind:'remove',id:top.id,before:{completedAt:100,collectedAt:200}}],
    page:0,updatedAt:300,completedAt:null,collectedAt:null,
  }}))
  await page.click('#backup-apply')
  await page.click('#start')
  await page.click('#undo')
  await expect(page.locator('#count')).toHaveText('293 / 293')
  await expect(page.locator('#save-status')).toHaveAttribute('data-status','saved')
  expect((await snapshot(page)).progress).toMatchObject({completedAt:100,collectedAt:200})
  await page.reload()
  await page.click('#album')
  await expect(page.locator('#actual-work')).toBeVisible()
  await expect(page.locator('.album-works')).toContainText(picnic.name)
})

test('首页可直接回到最近的未完成套装，不改写直达入口',async({page})=>{
  await page.goto('./?kit=tide-town')
  await page.click('#backup')
  const tide=JSON.parse(await fs.readFile('.kit-cache/tide-town/scene.json','utf8'))
  const piece=tide.pieces.find((p:{requires:string[]})=>!p.requires.length)
  const state={placed:[piece.id],history:[],page:0,updatedAt:123,completedAt:null,collectedAt:null}
  await input(page,JSON.stringify({id:'picnic',version:1,progress:state}))
  await expect(page.locator('#backup-preview')).toContainText('套装不匹配')
  await input(page,JSON.stringify({id:tide.id,version:tide.version,progress:state}))
  await page.click('#backup-apply')
  await expect(page.locator('#load-message')).toContainText('已从备份恢复')
  await page.goto('./?kit=picnic')
  await expect(page.locator('#resume-last')).toBeHidden()
  await page.goto('./')
  await expect(page.locator('#resume-last')).toContainText(tide.name)
  await page.click('#resume-last')
  await expect(page.locator('#count')).toHaveText('1 / 200')
})
