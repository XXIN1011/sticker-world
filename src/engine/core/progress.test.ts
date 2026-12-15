import { expect, test } from 'vitest'
import { resolveDrop } from './drop'
import { commit, fresh, historyLimit, restore, undo, type Piece, type Scene } from './rules'
import { decodeBackup, encodeBackup } from '../../storage/backup'
import { sheetNavigation } from '../camera/sections'

const pieces: Piece[] = ['base', 'leaf'].map((id, i) => ({
  id, name: id, image: id + '.png', width: 10, height: 10, sheet: [20,20,1], page: i, target: [20,20],
  pick: [5,5], anchor: [5,5], layer: i, requires: i ? ['base'] : [], region: 'plant',
}))
const scene: Scene = { id: 'plant', version: 1, name: '小盆栽', width: 100, height: 100,
  pages: pieces.map(p => ({id:p.id, label:p.name, width:100, height:100})),
  maxZoom: 4, groupedSheets: true, pieces, layers: pieces, byId: new Map(pieces.map(p=>[p.id,p])),
  regions: [{id:'plant',label:'盆栽',bounds:{x:0,y:0,width:100,height:100}}] }
const first = commit(scene, fresh(), {kind:'place',id:'base'}, 10)
const full = { ...commit(scene, first, {kind:'place',id:'leaf'}, 20), collectedAt: 30 }
const removed = commit(scene, full, {kind:'remove',id:'leaf'}, 40)

test('揭回两片、跨两次刷新撤销，恢复原完成与收藏时刻', () => {
  const partial = commit(scene, removed, {kind:'remove',id:'base'}, 50)
  expect(partial.collectedAt).toBeNull()
  const step = undo(scene, restore(scene, partial), 60)
  expect(step.completedAt).toBeNull()
  expect(undo(scene, restore(scene, step), 70)).toEqual({...full,updatedAt:70})
  expect(commit(scene, removed, {kind:'place',id:'leaf'}, 80).collectedAt).toBeNull()
})

test('无历史快照与旧版后续动作都能建立基准，撤销停在基准处', () => {
  const snapshot = {...first, history:[]}
  const next = commit(scene, restore(scene, snapshot), {kind:'place',id:'leaf'}, 25)
  for (const raw of [next, {...next,basePlaced:undefined}]) {
    const saved = restore(scene, restore(scene,raw))
    expect(saved.basePlaced).toEqual(['base'])
    expect(saved.history).toHaveLength(1)
    const baseline = undo(scene,saved)
    expect(baseline.placed).toEqual(['base'])
    expect(undo(scene,baseline)).toBe(baseline)
  }
})

test('超过历史上限时压缩到可重放基准，保留最近全部步骤', () => {
  let state = first
  for (let i=0; i<historyLimit; i++) state=commit(scene,state,{kind:i%2?'remove':'place',id:'leaf'},100+i)
  state = restore(scene,state,true)
  expect(state.history).toHaveLength(historyLimit)
  expect(state.basePlaced).toEqual(['base'])
  for (let i=0; i<historyLimit; i++) state=undo(scene,state)
  expect(state.placed).toEqual(['base'])
  expect(state.history).toEqual([])
})

test('可恢复新旧副本，校验码、版本、依赖、历史、页码和收藏不一致时拒绝', () => {
  const encoded = encodeBackup(scene,removed)
  expect(decodeBackup(scene,encoded)).toMatchObject({legacy:false,progress:removed})
  const old = {id:scene.id,version:1,progress:full}
  expect(decodeBackup(scene,JSON.stringify(old))).toMatchObject({legacy:true,progress:full})
  expect(()=>decodeBackup(scene,encoded.replace('leaf','fake'))).toThrow(/校验/)
  expect(()=>decodeBackup(scene,'{')).toThrow()
  expect(()=>decodeBackup({...scene,version:2},encoded)).toThrow(/版本/)
  expect(()=>decodeBackup({...scene,id:'other'},encoded)).toThrow(/不匹配/)
  for (const change of [{placed:['leaf']},{placed:['base','base']},{basePlaced:['leaf']},{page:2},{collectedAt:1},
    {history:[{kind:'place',id:'leaf'}]}, {history:[{kind:'place',id:'base',before:{completedAt:10}}]},
    {camera:{x:0,y:-1,scale:1}}, {section:'other'}, {section:'plant',sectionPart:1}]) {
    expect(()=>decodeBackup(scene,JSON.stringify({...old,progress:{...first,...change}}))).toThrow()
  }
})

test('切换分组、暂放、归位和揭回独立判断，移出窗口不改变落贴', () => {
  const nav=sheetNavigation(scene,true)
  expect(nav.toggle(fresh(),'plant')?.page).toBe(0)
  expect(nav.toggle({...fresh(),section:'plant'},'plant')).toBeUndefined()
  expect(nav.sectionIndex({...fresh(),page:1,section:'plant'})).toBe(1)
  expect(nav.target(first,1,'plant')).toBe('')
  const board={x:0,y:0,scale:1}, placed=new Set(first.placed)
  const drop=(x?:number,onSheet=false)=>resolveDrop(pieces[0],true,x===undefined?undefined:{x,y:20},onSheet,board,false,placed)
  expect(drop(20).action).toBeUndefined()
  expect(drop(50)).toMatchObject({kind:'rest',action:{kind:'remove'}})
  expect(drop(undefined,true)).toMatchObject({kind:'return',action:{kind:'remove'}})
  expect(drop()).toEqual({kind:'outside'})
  expect(resolveDrop(pieces[1],false,{x:20,y:20},false,board,false,new Set())).toMatchObject({kind:'blocked',prerequisite:'base'})
})
