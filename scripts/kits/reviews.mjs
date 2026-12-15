import {createHash} from 'node:crypto'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {safe,json,resource} from './schema.mjs'

export function classify(records, previous=[]) {
  assert(Array.isArray(previous),'reviews.json 需要数组')
  const index = new Map()
  for(const row of previous){
    assert(typeof row.id==='string' && /^[0-9a-f]{64}$/.test(row.hash) &&
      typeof row.reason==='string' && row.reason.trim() && !index.has(row.id),'复核记录缺少原因、哈希无效或 ID 重复')
    index.set(row.id,row)
  }
  const result={changed:[],pending:[],accepted:[],obsolete:[]}
  for(const row of records) {
    if(!row.warnings.length)continue
    const old=index.get(row.id)
    index.delete(row.id)
    const status=!old?'pending':old.hash===row.hash?'accepted':'changed'
    row.review=status
    if(status==='accepted')row.reason=old.reason
    result[status].push(row.id)
  }
  result.obsolete=[...index.keys()]
  return result
}

export function review(k,{root,scene},stats){
  const path=safe(k.root+'/reviews.json')
  const pieces=new Map(scene.pieces.map(p=>[p.id,p]))
  const hashes=new Map()
  function input(id) {
    if(!hashes.has(id)){
      const p=pieces.get(id)
      hashes.set(id,createHash('sha256').update(fs.readFileSync(resource(root,p.image)))
        .update(JSON.stringify([p,scene.pages[p.page],scene.boardScale])).digest('hex'))
    }
    return hashes.get(id)
  }
  for(const row of stats.pieces){
    if(!row.warnings.length)continue
    row.hash=createHash('sha256').update(JSON.stringify([input(row.id),row.warnings,row.hidden,
      row.sources.map(s=>[s.id,s.pixels,input(s.id)])])).digest('hex')
  }
  stats.kit={id:scene.id,version:scene.version}
  stats.review=classify(stats.pieces,fs.existsSync(path)?json(path):[])
}
