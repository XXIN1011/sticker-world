import fs from 'node:fs'
import path from 'node:path'
import {discover,resource,safe} from './schema.mjs'
import {readKit,runtimeFiles} from './catalog.mjs'

// Only ship artwork the browser needs. Individual PNGs stay available to QA.
for(const name of ['fonts','demo','sticker-mark.svg']){
  fs.cpSync(safe('public/'+name),safe('dist/'+name),{recursive:true})
}
for(const kit of discover().filter(k=>k.meta.status==='published')){
  const {scene,atlas,root}=readKit(kit)
  const directory=kit.legacy?kit.dir:'__kits/'+kit.dir
  for(const file of runtimeFiles(scene,atlas)){
    const target=resource('dist/'+directory,file)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    fs.copyFileSync(resource(root,file),target)
  }
}
