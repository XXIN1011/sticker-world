import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {discover,id,safe} from './schema.mjs'
import {index,paths,readKit} from './catalog.mjs'
import {create} from './template.mjs'
import {compile} from './compile.mjs'
import {inputs,reuse,verified} from './cache.mjs'
import {proof} from './proof.mjs'
import {verify} from './verify.mjs'
import {draw,publishLegacy} from './legacy.mjs'

sharp.cache(false) // Release Windows file handles before replacing verified output.

function publish(staged,dest){
  const previous=staged+'-previous'
  fs.mkdirSync(dest.slice(0,dest.lastIndexOf('/')),{recursive:true})
  if(fs.existsSync(dest))fs.renameSync(dest,previous)
  try{fs.renameSync(staged,dest)}
  catch(e){if(fs.existsSync(previous))fs.renameSync(previous,dest);throw e}
}

async function run(k,build,preview,input){
  const stage=fs.mkdtempSync(safe('.kit-stage-'))
  try{
    if(!build&&!k.legacy&&!input){
      await compile(k,paths(k,stage).root)
      await verify(k,readKit(k,stage))
      const cached=paths(k).root
      if(!fs.existsSync(cached))return
      for(const name of fs.readdirSync(paths(k,stage).root,{recursive:true})){
        const original=paths(k,stage).root+'/'+name
        if(!fs.statSync(original).isFile())continue
        const file=safe(cached+'/'+name)
        assert(fs.existsSync(file)&&fs.readFileSync(file).equals(fs.readFileSync(original)),file+' 与作者输入不同，请先运行 kit:build')
      }
    }
    if(build){
      if(k.legacy)await draw(k,stage)
      else await compile(k,paths(k,stage).root)
    }
    const info=readKit(k,build?stage:'.')
    const tiles=await verify(k,info)
    if(build){
      if(k.legacy)publishLegacy(k,stage)
      else {
        const fingerprint=input??inputs(k)
        assert(fingerprint===inputs(k),'编译期间素材发生变化，请重试')
        publish(info.root,paths(k).root)
        verified(k,fingerprint)
      }
    }
    if(preview)await proof({...readKit(k),paperColor:k.meta.paperColor},tiles)
  }catch(e){throw new Error(k.meta.id+' '+k.root+' '+e.message,{cause:e})}
  finally{await fs.promises.rm(stage,{recursive:true,force:true,maxRetries:2}).catch(console.warn)}
}
const [action,key,...extra]=process.argv.slice(2)
const entries=discover()
const published=entries.filter(k=>k.meta.status==='published')
const selected=key&&entries.find(k=>[k.dir,k.meta.id].includes(id(key)))
assert(!extra.length,'一次指定一个 ID')
if(action==='new'){
  assert(!selected,'已存在 '+key)
  await create(key)
}else if(['build','check','preview','play'].includes(action)){
  assert(selected,'未知套装 '+key)
  const preview=action==='preview'
  await run(selected,action==='build'||(!selected.legacy&&action!=='check'),preview)
  if(action!=='check'){
    const ready=entries.filter(k=>k===selected||fs.existsSync(paths(k).config+'/scene.json'))
    index(ready,action==='play'?selected.meta.id:undefined)
  }
  if(preview)console.log('试玩 npm run kit:play -- '+key+'  →  ?kit='+selected.meta.id)
  if(action==='play'){
    const server=await (await import('vite')).createServer({server:{host:'127.0.0.1'}})
    await server.listen()
    console.log(server.resolvedUrls.local[0]+'?kit='+selected.meta.id)
  }
}else{
  assert(['prepare','all','audit'].includes(action)&&!key,'命令或参数有误')
  for(const k of published){
    if(k.legacy){
      if(action!=='prepare')await run(k,action==='all',false)
      continue
    }
    const fingerprint=inputs(k)
    const cached=action!=='all'&&reuse(k,fingerprint)
    if(cached)console.log(k.meta.id,'复用已校验的素材')
    if(!cached||action==='audit')await run(k,!cached,false,fingerprint)
  }
  index(entries)
}
