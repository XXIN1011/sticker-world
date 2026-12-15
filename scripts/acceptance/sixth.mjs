import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import sharp from 'sharp'
import {json,save,safe} from '../kits/schema.mjs'

sharp.cache(false)
const id='proof-'+randomUUID()
const dir=safe(fs.mkdtempSync('.kit-stage-'))
const out=path.resolve(safe('art-check/upgrade/'+id))
fs.mkdirSync(out,{recursive:true})
const root=dir+'/content/kits/'+id,cache=dir+'/.kit-cache/'+id
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
function inventory(folder){
  return Object.fromEntries(fs.readdirSync(folder,{recursive:true}).filter(f=>fs.statSync(folder+'/'+f).isFile())
    .sort().map(f=>[f.replaceAll('\\','/'),hash(folder+'/'+f)]))
}
function run(args,mode='',fail){
  const result=spawnSync(process.execPath,[process.env.npm_execpath,'run',...args],{
    cwd:dir,encoding:'utf8',env:{...process.env,SAMPLE:id,PROOF:out,MODE:mode}
  })
  const log=result.stdout+'\n'+result.stderr
  fs.appendFileSync(out+'/run.log',log)
  if(fail){
    assert(result.status!==0 && fail.test(log),log)
    console.log('已拦截',String(fail))
  }else{
    assert.equal(result.status,0,log)
    console.log(args.join(' '),mode,'通过')
  }
}
const kit=(op,fail)=>run(['kit:'+op,'--',id],'',fail)
function browser(mode){
  const file = dir+'/content/release.json'
  const original = fs.readFileSync(file)
  const plan = json(file)
  if(mode !== 'removed') plan.published.push({id,version:1,total:8,pages:2,regions:mode==='auto'?0:2})
  save(file,plan)
  try { run(['build']) } finally { fs.writeFileSync(file,original) }
  run(['test:e2e','--','--config','scripts/acceptance/playwright.config.ts'],mode)
}
async function shape(key,n,color){
  const ring='<circle cx="36" cy="36" r="25" stroke="'+color+'" fill="none" stroke-width="16"/>'
  const rect='<rect x="6" y="6" width="60" height="60" rx="12" fill="'+color+'"/>'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72" width="'+72*n+'" height="'+72*n+'">'+(key==='ring'?ring:rect)+'</svg>'
  await sharp(Buffer.from(svg)).png().toFile(root+'/stickers/'+key+'.png')
}

console.log(id,out)
try{
  const sources=['content','templates','src','public','scripts','e2e','package.json','package-lock.json','index.html','tsconfig.json','vite.config.ts','playwright.config.ts']
  for(const f of sources)fs.cpSync(f,dir+'/'+f,{recursive:true,filter:file=>!['generated.ts','__kits'].includes(path.basename(file))})
  run(['prebuild'])
  const initial=inventory(dir)
  save(out+'/before.json',initial)
  kit('new')
  kit('new',/已存在/)
  kit('preview')
  assert(!fs.readFileSync(dir+'/src/content/generated.ts','utf8').includes(id))
  fs.unlinkSync(root+'/stickers/star.png')
  kit('build',/请补齐图片/)
  run(['prebuild'])
  const meta={...json(root+'/kit.json'),status:'published',navigation:true,sheetMode:'groups',panorama:'几何花园全景',maxZoom:6}
  save(root+'/kit.json',meta)
  const layout={width:480,height:400,boardScale:2,
    pages:[{id:'sun'},{id:'moon'}],
    regions:['left','right'].map((key,i)=>({id:key,label:key,x:i*240,y:0,width:240,height:400})),
    pieces:[]}
  await sharp({create:{width:960,height:800,channels:3,background:'#f7eacb'}}).png().toFile(root+'/base.png')
  const names=['ring','star','lake','cloud','seed','tree','stone','snow']
  for(const [i,key] of names.entries()){
    const density=i%3+1
    const target=i===1?[75,80]:[40+i%4*108,i<4?55:225]
    layout.pieces.push({id:key,name:i?'色块'+i:'圆窗',width:72,density,layer:i,target,
      requires:i===1?['ring']:i===4?['star']:[],pageId:i<4?'sun':'moon',
      regionId:target[0]<240?'left':'right',sheet:[60+i%4*92,135,1]})
    await shape(key,density,['#127d7a','#ee8745','#68af85','#9679ba'][i%4])
  }
  const layoutFile=root+'/layout.json'
  save(layoutFile,layout)
  kit('build')
  kit('check')
  fs.copyFileSync(root+'/base.png',root+'/reference.png')
  kit('preview')
  const stats=json(dir+'/art-check/kits/'+id+'/quality.json')
  assert(stats.differentPixels>0 && stats.pieces.some(p=>p.hidden>0&&p.hidden<1))
  fs.copyFileSync(dir+'/art-check/kits/'+id+'/diff.png',out+'/diff.png')
  save(out+'/quality.json',stats)
  fs.unlinkSync(root+'/reference.png')
  kit('preview')
  fs.cpSync(dir+'/art-check/kits/'+id,out+'/sheets',{recursive:true})
  fs.cpSync(cache,out+'/compiled',{recursive:true})
  const html=out+'/sheets/index.html'
  fs.writeFileSync(html,fs.readFileSync(html,'utf8').replaceAll('../../../.kit-cache/'+id+'/','../compiled/'))
  const previous=inventory(cache),catalog=hash(dir+'/src/content/generated.ts')
  kit('build')
  assert.deepEqual(inventory(cache),previous)
  assert.equal(hash(dir+'/src/content/generated.ts'),catalog)
  const after=inventory(dir)
  const changes=Object.keys(after).filter(f=>after[f]!==initial[f])
  save(out+'/changed.json',changes)
  assert(changes.every(f=>f==='src/content/generated.ts'||['.kit-cache/','art-check/kits/','content/kits/','public/__kits/'].some(prefix=>f.startsWith(prefix+id+'/'))))
  assert(Object.keys(initial).every(f=>f in after))
  browser('fixed')
  for(const [bad,reason] of [
    [p=>p[1].id=p[0].id,/重复 ID/],
    [p=>p[0].image='stickers/absent.png',/absent.png/],
    [p=>p[0].density=7,/density/],
    [p=>p[0].target=[-1,0],/target/],
    [p=>p[0].pick=[36,36],/pick/],
    [p=>p[0].requires=['star'],/循环/],
    [p=>p[1].sheet=p[0].sheet,/实体重叠/],
    [p=>p[1].pageId='missing',/pageId/],
    [p=>p[1].layer=-1,/前置层级/],
    [p=>p[1].image='../bad.png',/非法资源/],
  ]){
    const invalid=structuredClone(layout)
    bad(invalid.pieces)
    save(layoutFile,invalid)
    kit('build',reason)
    assert.deepEqual(inventory(cache),previous)
    assert.equal(hash(dir+'/src/content/generated.ts'),catalog)
  }
  save(layoutFile,layout)
  save(root+'/kit.json',{...meta,panorama:'改版全景'})
  await shape('ring',1,'#dc3125')
  kit('build')
  assert.notEqual(inventory(cache)['sheet-sun.webp'],previous['sheet-sun.webp'])
  assert.equal(inventory(cache)['sheet-moon.webp'],previous['sheet-moon.webp'])
  for(const [f,h] of Object.entries(initial))if(f.startsWith('public/')||f.startsWith('src/')&&f!=='src/content/generated.ts')assert.equal(hash(dir+'/'+f),h,f)
  browser('changed')
  delete layout.pages
  delete layout.regions
  for(const p of layout.pieces){delete p.pageId;delete p.regionId;delete p.sheet}
  save(layoutFile,layout)
  save(root+'/kit.json',{...meta,navigation:false,sheetMode:'plain'})
  kit('build')
  browser('auto')
  assert(path.resolve(root).startsWith(path.resolve(dir)+path.sep))
  await fs.promises.rm(root,{recursive:true})
  browser('removed')
  assert(!fs.readFileSync(dir+'/src/content/generated.ts','utf8').includes(id))
  for(const file of Object.keys(inventory(dir+'/dist'))){
    assert(!file.includes(id))
    if(/\.(html|css|js|json)$/.test(file))assert(!fs.readFileSync(dir+'/dist/'+file,'utf8').includes(id))
  }
  const final=inventory(dir)
  for(const [file,digest] of Object.entries(initial))assert.equal(final[file],digest,file)
  save(out+'/result.json',{id,initialFiles:Object.keys(initial).length,changes,negativeCases:10,unchanged:true,removed:true})
  console.log('隔离验收全部通过',out)
}finally{
  if(/^\.kit-stage-[a-zA-Z0-9]+$/.test(dir))await fs.promises.rm(dir,{recursive:true,maxRetries:2})
}
