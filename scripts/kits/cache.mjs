import fs from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {json,save,safe,resource} from './schema.mjs'
import {paths} from './catalog.mjs'

const marker = k => safe(paths(k).root+'/.verified.json')
function digest(files) {
  const hash = createHash('sha256')
  for(const file of files.sort()){
    const data=fs.readFileSync(safe(file))
    hash.update(JSON.stringify([file,data.length])).update(data)
  }
  return hash.digest('hex')
}
export function inputs(k) {
  const {root}=k
  const layout=json(safe(root+'/layout.json'))
  const files=['kit.json','layout.json','base.png'].map(name=>root+'/'+name)
  for(const p of layout.pieces)files.push(resource(root,p.image??'stickers/'+p.id+'.png'))
  for(const p of layout.pages??[])if(p.paper)files.push(resource(root,p.paper))
  for(const name of ['reference.png','reviews.json'])if(fs.existsSync(safe(root+'/'+name)))files.push(root+'/'+name)
  for(const name of fs.readdirSync('scripts/kits')){
    if(name.endsWith('.mjs')&&!name.endsWith('.test.mjs'))files.push('scripts/kits/'+name)
  }
  return JSON.stringify([process.version,process.platform,process.arch,sharp.versions,digest(files)])
}
function outputs(k) {
  const {root}=paths(k)
  const files=fs.readdirSync(root,{recursive:true}).map(name=>root+'/'+name.replaceAll('\\','/'))
    .filter(file=>file!==marker(k)&&fs.statSync(safe(file)).isFile())
  return digest(files)
}
export function reuse(k,input) {
  try{
    const previous=json(marker(k))
    return previous.input===input && previous.output===outputs(k)
  }catch{return false}
}
export function verified(k,input) {
  save(marker(k),{input,output:outputs(k)})
}
