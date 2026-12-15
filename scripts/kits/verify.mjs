import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {id,label,json,save,safe,resource,positive} from './schema.mjs'
import {review} from './reviews.mjs'
import {compose} from './compose.mjs'

const tuple=(v,n=2)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const inside=([x,y],w,h,box)=>x>=0&&y>=0&&x+w<=box.width&&y+h<=box.height
function unique(items,type){
  const map=new Map()
  for(const item of items){
    assert(!map.has(id(item.id)),type+' 重复 ID '+item.id)
    map.set(item.id,item)
  }
  return map
}
export function geometry(k,s){
  const {meta}=k
  assert(s.id===meta.id&&s.name===meta.name&&s.version===meta.version,'kit.json 与 scene.json 身份不符')
  assert(positive(s.width)&&positive(s.height)&&s.pieces.length&&s.pages.length,'空场景')
  unique(s.pages,'纸页')
  const regions=unique(s.regions??[],'区域'),pieces=unique(s.pieces,'贴纸')
  assert(!meta.navigation||regions.size,'navigation 需要 regions')
  for(const r of regions.values()){
    const {x,y,width,height}=r.bounds
    label(r.label)
    assert(tuple([x,y])&&positive(width)&&positive(height)&&(k.legacy?x<s.width&&y<s.height&&x+width>0&&y+height>0:inside([x,y],width,height,s)),r.id+' 区域越界')
  }
  for(const page of s.pages){
    label(page.label)
    assert(positive(page.width)&&positive(page.height)&&(page.region===undefined||regions.has(page.region)),page.id+' 页尺寸或区域错误')
  }
  const done=new Set(),visiting=new Set()
  const exceptions=k.legacy&&fs.existsSync(k.root+'/layer-exceptions.json')?json(k.root+'/layer-exceptions.json'):[]
  function visit(p){
    if(done.has(p.id))return
    assert(!visiting.has(p.id),'前置循环 '+[...visiting,p.id].join(' → '))
    visiting.add(p.id)
    assert(Array.isArray(p.requires),p.id+' requires 应为 ID 数组')
    for(const key of p.requires){
      const parent=pieces.get(key)
      assert(parent,p.id+' 无效前置 '+key)
      visit(parent)
      assert(parent.layer<=p.layer||exceptions.includes(key+'>'+p.id),p.id+' 前置层级过高 '+key)
    }
    visiting.delete(p.id)
    done.add(p.id)
  }
  for(const p of s.pieces){
    const page=s.pages[p.page],key='页 '+(page?.id??p.page)+' / '+p.id+' / '+p.image
    label(p.name)
    assert(page&&Number.isInteger(p.page)&&Number.isFinite(p.layer)&&positive(p.width)&&positive(p.height)&&positive(p.density??2),key+' 页码、层级或尺寸错误')
    assert((p.region===undefined||regions.has(p.region))&&(meta.sheetMode!=='groups'||regions.has(p.region)),key+' 无效区域')
    assert(tuple(p.target)&&p.target.every(Number.isInteger)&&inside(p.target,p.width,p.height,s),key+' target 越界或非整数')
    for(const prop of ['anchor','pick'])assert(tuple(p[prop])&&inside(p[prop],0,0,p),key+' '+prop+' 越界')
    for(const prop of ['snapLimit','tolerance'])assert(p[prop]===undefined||Number.isFinite(p[prop])&&p[prop]>0,key+' '+prop+' 应为正数')
    assert(tuple(p.sheet,3),key+' 需要 sheet 三元组')
    const [x,y,z]=p.sheet,w=p.width*z,h=p.height*z
    assert(z>0&&inside([x-w/2,y-h/2],w,h,page),key+' 纸页越界，请换页')
    assert(k.legacy||Math.max(w,h)*Math.min(320/page.width,200/page.height)>=5,key+' 手机上过小，请增大展示比例')
    visit(p)
  }
}

async function extract(k,{root,scene:s,atlas}){
  assert(atlas.length===s.pages.length,'图集页数不符')
  const allowed=new Set(k.legacy&&fs.existsSync(k.root+'/paper-exceptions.json')?json(k.root+'/paper-exceptions.json'):[])
  const tiles=new Map(),alpha=new Map(),issues=new Map()
  for(const [i,page] of s.pages.entries()){
    if(page.paper){
      const m=await sharp(resource(root,page.paper)).metadata()
      assert(m.width*page.height===m.height*page.width,page.id+' 纸张比例不符')
    }
    const pack=atlas[i],items=s.pieces.filter(p=>p.page===i)
    assert(items.length&&Object.keys(pack.parts).length===items.length,page.id+' 图集缺件、多件或空页')
    const {data,info}=await sharp(resource(root,pack.file)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const rects=[]
    for(const p of items){
      const key=page.id+' / '+p.id+' / '+p.image,d=p.density??2,w=p.width*d,h=p.height*d
      const where=pack.parts[p.id]
      assert(tuple(where)&&where.every(Number.isInteger)&&inside(where,w,h,info),key+' 图集缺件或越界')
      const [x,y]=where
      for(const [l,t,r,b,other] of rects)assert(x+w<=l||x>=r||y+h<=t||y>=b,key+' 图集重叠 '+other)
      rects.push([x,y,x+w,y+h,p.id])
      const src=resource(root,p.image),m=await sharp(src).metadata()
      assert(m.hasAlpha&&w===m.width&&h===m.height,key+' 透明通道或 density 错误')
      const original=await sharp(src).ensureAlpha().raw().toBuffer()
      const tile=Buffer.alloc(w*h*4),mask=Buffer.alloc(w*h)
      for(let row=0;row<h;row++){
        const start=((y+row)*info.width+x)*4
        data.copy(tile,row*w*4,start,start+w*4)
      }
      let edge=false
      for(let j=0;j<w*h;j++){
        const a=4*j
        mask[j]=tile[a+3]
        if(mask[j]!==original[a+3]||mask[j]&&tile.readUInt32LE(a)!==original.readUInt32LE(a))
          throw Error(key+' 图集像素改变，请重新打包')
        if(mask[j]>=128&&(j<w||j>=w*(h-1)||j%w===0||j%w===w-1))edge=true
      }
      const [px,py]=p.pick.map(n=>Math.floor(n*d))
      assert(px<w&&py<h&&mask[py*w+px]>=70,key+' 透明 pick 或空贴纸，请将取件点移到实体内')
      tiles.set(p.id,await sharp(tile,{raw:{width:w,height:h,channels:4}}).png().toBuffer())
      alpha.set(p.id,mask)
      const warnings=[]
      if(edge)warnings.push('疑似裁断')
      if(d<(s.boardScale??2))warnings.push('分辨率偏低')
      if(Math.min(p.width,p.height)*p.sheet[2]*Math.min(320/page.width,200/page.height)<18)warnings.push('手机难拾取')
      issues.set(p.id,warnings)
    }
    // Sample the actual silhouettes at twice paper resolution, not their bounding boxes.
    const ink=new Int32Array(page.width*page.height*4)
    for(const [j,p] of items.entries()){
      const [cx,cy,ratio]=p.sheet
      const gx=cx+(p.pick[0]-p.width/2)*ratio,gy=cy+(p.pick[1]-p.height/2)*ratio
      for(const other of items.slice(j+1)){
        const [ox,oy,oz]=other.sheet,od=other.density??2
        const ax=Math.floor(((gx-ox)/oz+other.width/2)*od)
        const ay=Math.floor(((gy-oy)/oz+other.height/2)*od)
        if(ax>=0&&ax<other.width*od&&ay>=0&&ay<other.height*od)
          assert(alpha.get(other.id)[ay*other.width*od+ax]<70,page.id+' 实体重叠 '+p.id+' pick 被 '+other.id+' 遮住，请移动')
      }
      const [x,y,z]=p.sheet,d=p.density??2,l=x-p.width*z/2,t=y-p.height*z/2
      const mask=alpha.get(p.id)
      for(let v=Math.floor(t*2);v<(t+p.height*z)*2;v++)for(let u=Math.floor(l*2);u<(l+p.width*z)*2;u++){
        const a=Math.floor(((u+.5)/2-l)*d/z),b=Math.floor(((v+.5)/2-t)*d/z)
        if(a<0||a>=p.width*d||b<0||b>=p.height*d||mask[b*p.width*d+a]<70)continue
        const index=v*page.width*2+u
        if(ink[index]){
          const msg=page.id+' '+p.id+' 与 '+items[ink[index]-1].id+' 实体重叠，请拆页或调整 sheet'
          if(!allowed.has(items[ink[index]-1].id+'>'+p.id))throw Error(msg)
          if(!issues.get(p.id).includes(msg))issues.get(p.id).push(msg)
        }
        ink[index]=j+1
      }
    }
  }
  return {tiles,alpha,issues}
}
async function visibility(s,tiles,issues){
  const scale=s.boardScale??2,stride=s.width*scale
  const front=new Uint32Array(stride*s.height*scale)
  const rows=[],layers=[...s.pieces].sort((a,b)=>a.layer-b.layer).reverse()
  for(const [i,p] of layers.entries()){
    const w=p.width*scale,h=p.height*scale,counts=new Map()
    const mask=await sharp(tiles.get(p.id)).resize(w,h,{fit:'fill'}).extractChannel('alpha').raw().toBuffer()
    let total=0,hidden=0
    for(let j=0;j<mask.length;j++)if(mask[j]>=70){
      total++
      const at=(p.target[1]*scale+Math.floor(j/w))*stride+p.target[0]*scale+j%w
      const above=front[at]
      if(above){hidden++;counts.set(above,(counts.get(above)??0)+1)}
      else if(mask[j]>=180)front[at]=i+1
    }
    const warnings=issues.get(p.id)
    if(!total||total===hidden)warnings.push('完全遮住或缩小后不可见')
    else if(hidden/total>.85)warnings.push('可见过少')
    rows.push({id:p.id,page:s.pages[p.page].id,hidden:total?hidden/total:1,
      sources:[...counts].sort((a,b)=>b[1]-a[1]).map(([n,pixels])=>({id:layers[n-1].id,pixels})),warnings})
  }
  return rows.reverse()
}
async function compare(actual,file,out){
  const {data,info}=await sharp(actual).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const m=await sharp(file).metadata()
  assert(m.width===info.width&&m.height===info.height,file+' 请按底卡像素尺寸对齐')
  const expected=await sharp(file).ensureAlpha().raw().toBuffer()
  let different=0
  for(let i=0;i<data.length;i+=4){
    if(data.readUInt32LE(i)!==expected.readUInt32LE(i)){different++;data.writeUInt32BE(0xf12190ff,i)}
    else for(let c=0;c<3;c++)data[i+c]*=.57
  }
  await sharp(data,{raw:info}).png().toFile(out)
  return different
}
export async function verify(k,info){
  const {scene:s,root,report}=info,scale=s.boardScale??2
  geometry(k,s)
  for(const f of [s.base,s.reference]){
    const m=await sharp(resource(root,f)).metadata()
    assert(m.width===s.width*scale&&m.height===s.height*scale,f+' 检查底卡倍率')
  }
  const cover=await sharp(resource(root,s.cover)).metadata()
  assert(Math.abs(cover.height-cover.width*s.height/s.width)<=(k.legacy?0:.51),'封面比例不符')
  const {tiles,alpha,issues}=await extract(k,info)
  const actual=await compose(s,root,tiles)
  fs.mkdirSync(report,{recursive:true})
  fs.writeFileSync(report+'/composite.png',actual)
  const different=await compare(actual,resource(root,s.reference),report+'/overlay.png')
  assert(!different,'图集合成与成品不一致 '+different+' 像素，检查 '+report+'/overlay.png')
  const independent=resource(k.root,'reference.png')
  const stats={different,reference:'缺少独立美术对照',pieces:await visibility(s,tiles,issues)}
  if(fs.existsSync(independent)){
    stats.reference=independent
    stats.differentPixels=await compare(actual,independent,report+'/diff.png')
  }else if(fs.existsSync(report+'/diff.png'))fs.unlinkSync(report+'/diff.png')
  if(k.legacy){
    const check=await import('../../'+k.root+'/check.mjs')
    await check.default(s,new Map(s.pieces.map(p=>[p.id,p])),(key,x,y)=>{
      const p=s.pieces.find(p=>p.id===key),d=p.density??2
      return alpha.get(key)[Math.floor(y*d)*p.width*d+Math.floor(x*d)]
    })
    if(check.master)stats.reference=check.master
  }
  review(k,info,stats)
  save(report+'/quality.json',stats)
  console.log(k.meta.id,s.pieces.length+' 片',s.pages.length+' 页',stats.reference,'待复核',stats.review.changed.length+stats.review.pending.length,'已记录',stats.review.accepted.length)
  return tiles
}
