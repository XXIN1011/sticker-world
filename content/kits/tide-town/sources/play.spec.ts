import {test,expect} from '@playwright/test'
import {Player} from '../../../../e2e/player'
import fs from 'node:fs'
import {focus,position} from '../../../../src/engine/camera/layout'
test('潮汐小镇 · 逐页完成、恢复、收藏',async({page,isMobile})=>{
test.setTimeout(360000)
const s=JSON.parse(fs.readFileSync('.kit-cache/tide-town/scene.json','utf8'))
const g=new Player(page,isMobile,s), errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
await page.goto('./?kit=tide-town')
await g.start({navigate:false})
const shot=async n=>page.screenshot({path:'art-check/tide-'+n+'-'+isMobile+'.png',fullPage:true})
await shot('open')
const saved=()=>expect(page.locator('#save-status')).toHaveText('已保存到此浏览器')
let count=0
for(let [j,pg] of s.pages.entries()){
if(j)await page.locator('#next').click()
await expect(page.locator('#page-number')).toHaveText((j+1)+' / '+s.pages.length)
if(!j){await page.locator('#zoom-in').click();await page.locator('#region-select').selectOption(pg.region)}
await page.locator('#region-select').selectOption(pg.region)
await page.waitForTimeout(130)
let rect=await page.locator('#board-window').boundingBox()
let home={scale:Math.min(rect.width/s.width,rect.height/s.height)},f=focus(s.regions.find(r=>r.id===pg.region).bounds,rect,home,9)
let {board:b}=position({...s,groupedSheets:true},rect,f.zoom,f.center,{},home)
const point=p=>({x:b.x+(p.target[0]+p.pick[0])*b.scale,y:b.y+(p.target[1]+p.pick[1])*b.scale+(isMobile?29:0)})
let items=s.pieces.filter(p=>p.page===j)
console.log(isMobile,j,pg.label,count)
if(!j){
let a=items[1],to=point(a),from=await g.sheet(a),loose={x:to.x+37,y:to.y+36}
await g.drag(from,loose)
await expect(page.locator('#return')).toBeVisible()
await g.drag({...loose,y:loose.y-(isMobile?29:0)},to)
await g.count(1)
await page.locator('#undo').click()
await g.count(0)
await g.drag(from,to)
await g.count(1)
await saved()
await page.reload()
await g.start({navigate:false,label:'继续贴'})
await g.count(1)
await page.locator('#region-select').selectOption(pg.region)
items.splice(1,1);count++
}
if(j===13||j===19)await shot(j)
for(let p of items){
let to=point(p)
if(to.y>rect.y+rect.height-3){await page.locator('#region-select').selectOption('');to=await g.board(p)}
await g.drag(await g.sheet(p),to)
count++
if(count<s.pieces.length)try{await g.count(count)}catch(e){console.log('miss',p.name,p.id,to,rect,b);throw e}
if(count<s.pieces.length)await page.locator('#region-select').selectOption(pg.region)
}
}
await expect(page.locator('#actual-work')).toBeVisible()
await shot('complete')
await page.locator('#collect').click()
await saved()
await page.reload()
await page.locator('#album').click()
await expect(page.locator('#actual-work')).toBeVisible()
expect(errors).toEqual([])
})
