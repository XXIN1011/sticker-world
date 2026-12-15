import fs from 'node:fs'
import {save,json,id,safe} from './schema.mjs'

export function create(key){
  const root=safe('content/kits/'+id(key))
  if(json('content/release.json').archived.some(k=>k.id===key))throw Error('归档 ID 不可复用 '+key)
  const source=safe('templates/window-garden')
  fs.mkdirSync('content/kits',{recursive:true})
  fs.mkdirSync(root)
  fs.cpSync(source,root,{recursive:true,errorOnExist:true,force:false})
  save(root+'/kit.json',{...json(root+'/kit.json'),id:key})
  console.log(root,'草稿已创建，字段说明见 docs/制作手册.md')
}
