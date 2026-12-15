import fs from 'node:fs'
import {test,expect} from '@playwright/test'
import {discover} from '../kits/schema.mjs'
import {Player} from '../../e2e/player'

test('隔离构建的真实指针与收藏',async({page,isMobile})=>{
  const {SAMPLE:id,PROOF:out,MODE:mode}=process.env
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto('./')
  const link=page.locator('a[href="?kit='+id+'"]')
  if(mode==='removed'){
    await expect(link).toHaveCount(0)
    const links=await page.locator('.kit-link').allTextContents()
    expect(links).toEqual(discover().filter(k => k.meta.status === 'published').map(k => k.meta.name))
    for(const name of links){
      await page.getByRole('link',{name,exact:true}).click()
      await page.locator('#start').click()
      await expect(page.locator('#count')).toHaveText(/^0 \/ \d+$/)
      await expect(page.locator('#stage canvas')).toHaveCount(4)
      await page.locator('#back').click()
    }
    expect(errors).toEqual([])
    return
  }
  const s=JSON.parse(fs.readFileSync('.kit-cache/'+id+'/scene.json','utf8'))
  const game=new Player(page,isMobile,s)
  await link.click()
  await expect(page.locator('#title')).toHaveAttribute('aria-label',s.name)
  await page.goto('./?kit='+id)
  await game.start({navigate:false})
  const [a,b]=s.pieces
  const saved=()=>expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
  if(mode==='auto'){
    await expect(page.locator('#region-select')).toHaveCount(0)
    // Four 88-unit squares plus five 10-unit gaps require 402 units. The paper is 400 wide.
    expect(s.pages.map(p=>p.id)).toEqual(['auto-1','auto-2'])
    expect(s.pieces.map(p=>p.page)).toEqual([0,0,0,0,0,0,1,1])
    await expect(page.locator('#page-number')).toHaveText('1 / 2')
    await page.screenshot({path:out+'/auto-'+isMobile+'.png',fullPage:true})
    for(const [i,p] of s.pieces.entries()){
      await game.place(p.id)
      if(i<7)await game.count(i+1)
    }
    await expect(page.locator('#actual-work')).toBeVisible()
    expect(errors).toEqual([])
    return
  }
  await expect(page.locator('#region-select option').first()).toHaveText(mode==='changed'?'改版全景':'几何花园全景')
  await expect(page.locator('#page-number')).toHaveText('1 / 2')
  await page.screenshot({path:out+'/'+mode+'-'+isMobile+'.png',fullPage:true})
  const pixel=await page.locator('#stage canvas').nth(2).evaluate((canvas:HTMLCanvasElement,xy)=>{
    const rect=canvas.getBoundingClientRect()
    return [...canvas.getContext('2d')!.getImageData((xy.x-rect.left)*canvas.width/rect.width,(xy.y-rect.top)*canvas.height/rect.height,1,1).data]
  },await game.sheet(a))
  if(mode==='changed'){
    expect(pixel[0]).toBeGreaterThan(pixel[1])
    expect(errors).toEqual([])
    return
  }
  expect(pixel[0]).toBeLessThan(pixel[1])
  await game.drag(await game.sheet(a,[36,36]),await game.board(a))
  await game.count(0)
  await expect(page.locator('#return')).toBeHidden()
  await game.place(b.id)
  await expect(page.locator('#board-feedback-title')).toHaveText('先贴'+a.name)
  await page.locator('#return').click()
  const nudge={x:43,y:34}
  await game.place(a.id,{nudge})
  await expect(page.locator('#return')).toBeVisible()
  await game.drag(await game.board(a,{from:true,nudge}),await game.board(a))
  await game.count(1)
  await page.locator('#undo').click()
  await game.count(0)
  await game.place(a.id)
  await game.count(1)
  await saved()
  await page.reload()
  await game.start({navigate:false,label:'继续贴'})
  await game.count(1)
  for(const [i,p] of s.pieces.entries()){
    if(i===0)continue
    await game.place(p.id)
    if(i<s.pieces.length-1)await game.count(i+1)
  }
  await expect(page.locator('#actual-work')).toBeVisible()
  await page.screenshot({path:out+'/complete-'+isMobile+'.png',fullPage:true})
  await page.locator('#collect').click()
  await saved()
  await page.reload()
  await page.locator('#album').click()
  await expect(page.locator('#actual-work')).toBeVisible()
  await page.locator('#back').click()
  await page.locator('#start').click()
  await expect(page.locator('#collect')).toHaveText('打开贴纸册')
  expect(errors).toEqual([])
})

