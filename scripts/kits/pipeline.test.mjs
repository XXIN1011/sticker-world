import {test,expect} from 'vitest'
import {grip,paginate} from './layout.mjs'
import {discover,manifest,resource} from './schema.mjs'
import {geometry} from './verify.mjs'
import {shelves} from './atlas.mjs'
import {readKit} from './catalog.mjs'

const all=discover()
test('旧版公开 ID、别名和内容版本稳定',()=>{
  expect(all.filter(k=>k.legacy).map(k=>[k.dir,k.meta.id,k.meta.version])).toEqual([
    ['bakery','corner-bakery',1],['flower-stall','rain-flower-stall',1],['grocery','grocery',4],
    ['service','service',3],['picnic','picnic',1],
  ])
  for(const k of all.filter(k=>k.legacy))geometry(k,readKit(k).scene)
})
test('区域可以跨页，分组与页码独立',()=>{
  const {scene}=readKit(all.find(k=>k.meta.id==='picnic'))
  expect(scene.regions).toHaveLength(12)
  expect(new Set(scene.pieces.map(p=>[p.page,p.region].join('/'))).size).toBe(13)
})
test('文案、路径和样式拒绝越界输入',()=>{
  for(const invalid of [{schemaVersion:2},{order:1.1},{name:'<img>'},{id:'../test'},{paperColor:'url(bad)'},{inspect:'yes'}]){
    expect(()=>manifest({...all[0].meta,...invalid})).toThrow()
  }
  for(const file of ['../a.png','C:/a.png','x\\a.png','%2e%2e/a.png','/absolute.png']){
    expect(()=>resource('content',file)).toThrow()
  }
})
test('孔洞取件点按真实像素换算，不修改目标或锚点',()=>{
  const alpha=new Uint8Array(100).fill(255)
  for(let y=3;y<7;y++)alpha.fill(0,10*y+3,10*y+7)
  const pick=grip(alpha,10,10,2)
  expect(pick.map(n=>n*2)).toEqual(grip(alpha,10,10,1))
  expect(alpha[Math.floor(pick[1]*2)*10+Math.floor(pick[0]*2)]).toBe(255)
  expect(()=>grip(new Uint8Array(100),10,10,1)).toThrow()
})
test('自动排页分页并保留固定位置和全尺寸图集',()=>{
  const pieces=Array.from({length:16},(_,i)=>({id:'n'+i,width:80,height:80,density:i%3+1,target:[17,13],anchor:[9,15]}))
  const input={pages:[{id:'first'}],pieces:structuredClone(pieces)}
  Object.assign(input.pieces[0],{pageId:'first',sheet:[80,80,1]})
  const pages=paginate(input,pieces)
  expect(pages.length).toBeGreaterThan(1)
  expect(pieces[0].sheet).toEqual([80,80,1])
  expect(pieces.every(p=>p.target[0]===17&&p.anchor[1]===15)).toBe(true)
  expect(shelves(pieces).parts.n2).toEqual([2,2])
  expect(shelves([{...pieces[0],density:30,width:500}])).toBeUndefined()
})
