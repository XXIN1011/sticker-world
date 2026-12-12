import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {pack} from './atlas.mjs'
import {paths} from './catalog.mjs'
import {json,save,safe,resource} from './schema.mjs'

// Run original illustrators in a private working tree. Only trusted adapters
// specify executable code. No script path comes from a kit manifest.
export async function draw(k,stage){
  const {script,limit,seed,source}=await import('../../'+k.root+'/adapter.mjs')
  const {root,config}=paths(k,stage)
  fs.mkdirSync(root,{recursive:true})
  fs.mkdirSync(config,{recursive:true})
  if(seed)fs.copyFileSync(safe(k.root+'/'+seed),config+'/scene.json')
  // Keep large originals scoped to their own illustrator.
  fs.cpSync('scripts',stage+'/scripts',{recursive:true,filter:file=>{
    if(!fs.statSync(safe(file)).isDirectory())return true
    const name=path.basename(file)
    return !name.endsWith('-source') || name===source
  }})
  execFileSync(process.execPath,['scripts/'+script],{cwd:stage,stdio:'inherit'})
  if(limit){
    const scene=json(config+'/scene.json')
    save(config+'/atlases.json',await pack(scene,root,limit))
    await sharp(resource(root,scene.reference)).resize({width:840}).webp({quality:85}).toFile(resource(root,scene.cover))
  }
}

// Keep unrelated source files in the same directories intact.
export function publishLegacy(k,stage){
  const staged=paths(k,stage),dest=paths(k),changed=[]
  fs.mkdirSync(stage+'/rollback')
  try{
    for(const part of ['root','config']){
      for(const f of fs.readdirSync(staged[part],{recursive:true})){
        const input=staged[part]+'/'+f,output=safe(dest[part]+'/'+f)
        if(fs.statSync(input).isDirectory()){fs.mkdirSync(output,{recursive:true});continue}
        const exists=fs.existsSync(output)
        if(exists&&fs.readFileSync(input).equals(fs.readFileSync(output)))continue
        const backup=stage+'/rollback/'+changed.length
        if(exists)fs.copyFileSync(output,backup)
        changed.push({output,backup:exists&&backup})
        fs.copyFileSync(input,output)
      }
    }
  }catch(error){
    for(const {output,backup} of changed.reverse()){
      if(backup)fs.copyFileSync(backup,output)
      else if(fs.existsSync(output))fs.unlinkSync(output)
    }
    throw error
  }
}
