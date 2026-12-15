import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

export const json = file => JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
export const save = (file,data) => fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n')
export const positive = n => Number.isSafeInteger(n) && n > 0
export function id(value) {
  assert(typeof value==='string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value) &&
    !/^(con|prn|aux|nul|com\d|lpt\d|constructor|prototype)$/.test(value),'非法 ID '+value)
  return value
}
export function label(value) {
  assert(typeof value==='string' && value.trim() && !/[<>&"\x00-\x1f]/.test(value),'文案必须是非空纯文本 '+value)
  return value
}
// All author paths are relative. Refuse junctions as well as traversal on Windows.
export function safe(file) {
  const relative=path.relative(process.cwd(),path.resolve(file))
  assert(relative && !relative.startsWith('..') && !path.isAbsolute(relative),'路径越界 '+file)
  let current='.'
  for(const part of relative.split(path.sep)){
    current=path.join(current,part)
    assert(!fs.lstatSync(current,{throwIfNoEntry:false})?.isSymbolicLink(),'拒绝链接 '+file)
  }
  return file
}
export function resource(root,file) {
  assert(typeof file==='string' && /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(png|webp)$/.test(file),'非法资源路径 '+file)
  return safe(path.join(root,file))
}

export function fields(record,keys,where) {
  const allowed=keys.split(' ')
  for(const key of Object.keys(record))assert(allowed.includes(key),where+' 未知字段 '+key)
}
export function manifest(input) {
  fields(input,'schemaVersion id name version status order title subtitle description coverAlt finishTitle inspect restart restartName sheetMode navigation panorama maxZoom referenceZoom format compactTitle paperColor','kit.json')
  const m={order:100, title:[input.name],subtitle:input.name,restartName:input.name,
    panorama:'全景',inspect:false,sheetMode:'plain',restart:false,navigation:false,
    maxZoom:3.5,referenceZoom:3,format:'standard',compactTitle:false,...input}
  id(m.id)
  assert(m.schemaVersion===1 && positive(m.version) && Number.isSafeInteger(m.order),'检查 schemaVersion、version、order')
  assert(['draft','published'].includes(m.status),'status 只能是 draft 或 published')
  assert(Array.isArray(m.title) && m.title.length>=1 && m.title.length<=2,'title 应有一到两行')
  for(const s of [m.name,...m.title,m.subtitle,m.description,m.coverAlt,m.finishTitle,m.panorama,m.restartName]) label(s)
  for(const key of ['inspect','restart','navigation','compactTitle']) assert(typeof m[key]==='boolean',key+' 应为布尔值')
  assert(['plain','detail','groups'].includes(m.sheetMode) && ['standard','wide','portrait'].includes(m.format),'检查 sheetMode 和 format')
  assert([m.maxZoom,m.referenceZoom].every(n=>Number.isFinite(n)&&n>=1&&n<=32),'缩放范围 1–32')
  if(m.paperColor!==undefined) assert(typeof m.paperColor==='string' && /^#[0-9a-f]{6}$/i.test(m.paperColor),'paperColor 应为 #RRGGBB')
  return m
}
export function discover() {
  const entries=[], keys=new Set()
  for(const parent of ['content/legacy','content/kits']){
    if(!fs.existsSync(safe(parent)))continue
    for(const dir of fs.readdirSync(parent).sort()){
      const root=safe(parent+'/'+dir)
      if(!fs.statSync(root).isDirectory())continue
      const legacy=parent==='content/legacy'
      const file=safe(root+'/kit.json')
      if(!legacy && !fs.existsSync(file)) continue
      try{
        const meta=manifest(json(file))
        for(const key of new Set([id(dir),meta.id])){
          assert(!keys.has(key),'重复 ID 或别名 '+key)
          keys.add(key)
        }
        assert(legacy || meta.id===dir,'目录名必须等于 ID')
        entries.push({dir,root,legacy,meta})
      }catch(e){throw new Error(file+' '+e.message)}
    }
  }
  const reserved = new Set(json(safe('content/release.json')).archived.map(a=>a.id))
  for(const k of entries)assert(!reserved.has(k.dir)&&!reserved.has(k.meta.id),'归档 ID 不可复用 '+k.meta.id)
  return entries.sort((a,b)=>a.meta.order-b.meta.order || (a.meta.id<b.meta.id?-1:1))
}
