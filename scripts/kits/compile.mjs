import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {fields,id,json,save,label,safe,positive,resource} from './schema.mjs'
import {grip,paginate} from './layout.mjs'
import {geometry} from './verify.mjs'
import {pack} from './atlas.mjs'

import {compose} from './compose.mjs'

export async function compile({root,meta},out){
  const layout=json(safe(root+'/layout.json'))
  fields(layout,'width height boardScale regions pages pieces','layout.json')
  for(const p of layout.pages??[]) fields(p,'id label width height regionId paper','page '+p.id)
  for(const r of layout.regions??[]) fields(r,'id label x y width height','region '+r.id)
  for(const p of layout.pieces??[]){
    fields(p,'id name width height density image target layer requires pick anchor regionId pageId sheet displayScale tolerance snapLimit','piece '+p.id)
    if(p.image!==undefined)assert(typeof p.image==='string'&&p.image.startsWith('stickers/')&&p.image.endsWith('.png'),p.id+' 非法资源路径 '+p.image+'，请使用 stickers/*.png')
  }
  const {width,height,boardScale=2}=layout
  assert([width,height,boardScale].every(positive)&&Math.max(width,height)*boardScale<=8192,'检查底卡尺寸和 boardScale')
  assert(Array.isArray(layout.pieces)&&layout.pieces.length,'layout.json 需要 pieces')
  const inputs=layout.pieces.map(p=>resource(root,p.image??'stickers/'+id(p.id)+'.png'))
  const missing=[resource(root,'base.png'),...inputs,...(layout.pages??[]).filter(p=>p.paper).map(p=>resource(root,p.paper))].filter(f=>!fs.existsSync(f))
  assert(!missing.length,'请补齐图片 '+missing.join(', '))
  const base=await sharp(resource(root,'base.png')).metadata()
  assert(base.format==='png'&&base.width===width*boardScale&&base.height===height*boardScale,'base.png 尺寸或格式不符，请检查 boardScale')
  fs.mkdirSync(out+'/stickers',{recursive:true})
  fs.copyFileSync(resource(root,'base.png'),out+'/base.png')
  const pieces=[],ids=new Set()
  for(const [i,p] of layout.pieces.entries()){
    assert(!ids.has(id(p.id)),'重复 ID '+p.id)
    ids.add(p.id)
    const image='stickers/'+p.id+'.png',file=inputs[i]
    const {width:w,height:h,hasAlpha,format}=await sharp(file).metadata()
    assert(hasAlpha&&format==='png'&&w<=4092&&h<=8188,file+' 请提供符合图集大小的透明 PNG')
    const density=p.density??(p.width?w/p.width:p.height?h/p.height:2)
    assert(positive(density)&&density<=32 && positive(w/density)&&positive(h/density) &&
      (p.width===undefined||p.width*density===w)&&(p.height===undefined||p.height*density===h),file+' density 与尺寸不符')
    const alpha=await sharp(file).extractChannel('alpha').raw().toBuffer()
    let pick=p.pick
    try{pick??=grip(alpha,w,h,density)}catch(e){throw new Error(file+' '+e.message)}
    fs.copyFileSync(file,out+'/'+image)
    pieces.push({id:p.id,name:label(p.name),image,width:w/density,height:h/density,density,
      target:p.target,layer:p.layer,requires:p.requires??[],pick,anchor:p.anchor??pick,
      region:p.regionId,snapLimit:p.snapLimit,tolerance:p.tolerance})
  }
  const pages=paginate(layout,pieces)
  for(const page of pages)if(page.paper){
    const file=resource(root,page.paper)
    assert(page.paper.startsWith('papers/'),'请将纸张放入 papers/')
    fs.mkdirSync(out+'/papers',{recursive:true})
    page.paper='papers/'+page.id+'.'+page.paper.split('.').at(-1)
    fs.copyFileSync(file,out+'/'+page.paper)
  }
  const regions=layout.regions?.map(({id,label,x,y,width,height})=>({id,label,bounds:{x,y,width,height}}))
  const scene={id:meta.id,version:meta.version,name:meta.name,width,height,boardScale,base:'base.png',
    cover:'cover.webp',reference:'reference.png',pages,pieces,regions:regions?.length?regions:undefined}
  geometry({meta},scene)
  save(out+'/scene.json',scene)
  save(out+'/atlases.json',await pack(scene,out))
  const completed=await compose(scene,out)
  fs.writeFileSync(out+'/reference.png',completed)
  await sharp(completed).resize({width:840,withoutEnlargement:true}).webp({quality:90}).toFile(out+'/cover.webp')
}
