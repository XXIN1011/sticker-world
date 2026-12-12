import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { backing } from './paper.mjs'
import { separate } from './ink.mjs'

const root='public/picnic/', out='art-check/picnic/'
for(const dir of [root+'pieces',out,'src/picnic']) await mkdir(dir,{recursive:true})
const scene={
  id:'picnic',name:'秋日精灵野餐会',version:1,width:1312,height:1828,
  base:'base.webp',cover:'cover.webp',reference:'reference.webp',
  pages:[],regions:[],pieces:[]
}
const packs=[], overlays=[], groups=new Map()
let page,region
const lines=await readFile('scripts/picnic/layout.txt','utf8')
const plans=[[],[],[]]
for(const line of lines.trim().split(/\r?\n/)) {
  if(!line || line.startsWith('#')) continue
  const [ids,name,...values]=line.split(' ')
  if(ids.includes('.')) {
    const [p,key]=ids.split('.')
    page=Number(p)-1
    region=key
    groups.set(region,name)
  } else {
    const [x,y,w,h,layer,...parents]=values.map(Number)
    plans[page].push({region,ids:ids.split(',').map(Number),name,x,y,w,h,layer,parents})
  }
}

// Keep the contours deep navy and temper reds and yellows to match printed inks.
function printColors(input) {
  return input.modulate({saturation:.78}).linear([.91,.91,.9],[16,15,23])
}
const lossless={lossless:true,effort:3}
const base=await printColors(sharp('scripts/picnic/base.png').ensureAlpha().resize(scene.width*2,scene.height*2,{fit:'fill'})).webp({quality:93,smartSubsample:true}).toBuffer()
await writeFile(root+scene.base,base)

// Largest solid disk in the silhouette. A center-of-box grip often lands
// in a gap between ladder rungs or in the handle of a basket.
function grip({rgba,width:w,height:h}) {
  const d=new Uint16Array(w*h)
  let best=0
  for(let i=w;i<d.length-w;i++) if(rgba[i*4+3]>180) d[i]=1+Math.min(d[i-1],d[i-w])
  for(let i=d.length-w-1;i>=w;i--) {
    d[i]=Math.min(d[i],1+Math.min(d[i+1],d[i+w]))
    if(d[i]>d[best]) best=i
  }
  return [(best%w+.5)/w,(Math.floor(best/w)+.5)/h]
}

for(const [page,plan] of plans.entries()) {
  const num=page+1
  const {tile,w,h,parts}=await separate(num,num===1?[[378,261],[377,308],[375,354],[86,632],[148,635],[280,658],[282,662],[683,1383],[774,1402]]:[])
  const labels=[...new Set(plan.map(p=>groups.get(p.region)))]
  scene.pages.push({id:'paper-'+num,label:labels.join(' · '),width:w,height:h})
  const pack={file:'atlas-'+num+'.webp',parts:{}}
  packs.push(pack)
  const paper=[],atlas=[]
  const key=i=>'p'+num+'-'+i
  let left=3,top=3,bottom=3
  const used=new Set()
  for(const {ids,name,x,y,w:width,h:height,layer,parents,region} of plan) {
    for(const i of ids) {
      assert(!used.has(i),name)
      used.add(i)
    }
    const id=key(ids[0]), art=tile(ids)
    const pw=Math.round(width/2),ph=Math.round(height/2)
    const target=[Math.round((x-86)/2),Math.round(y/2)]
    const size=+Math.min(art.width/pw,art.height/ph).toFixed(5)
    const sheet=[art.l+art.width/2,art.t+art.height/2,size]
    const pick=grip(art).map((v,i)=>+(v*(i?ph:pw)).toFixed(2))
    const piece={id,name,page,density:1,region,width:pw,height:ph,target,sheet,pick,anchor:pick,layer,requires:parents.map(key),image:'pieces/'+id+'.webp',tolerance:5}
    for(const support of piece.requires) assert(scene.pieces.some(p=>p.id===support),id+' before '+support)
    scene.pieces.push(piece)
    const input=await printColors(sharp(art.rgba,{raw:art.raw}).resize(pw,ph,{fit:'fill',kernel:'lanczos3'})).webp(lossless).toBuffer()
    await writeFile(root+piece.image,input)
    overlays.push({input:await sharp(input).resize(pw*2,ph*2,{fit:"fill"}).png().toBuffer(),left:target[0]*2,top:target[1]*2,layer,id})
    if(left+pw+3>1536){ left=3; top=bottom+6 }
    pack.parts[id]=[left,top]
    atlas.push({left,top,input})
    left+=pw+6
    bottom=Math.max(bottom,top+ph)
    const sw=Math.round(pw*size*2),sh=Math.round(ph*size*2)
    paper.push({left:Math.round(sheet[0]*2-sw/2),top:Math.round(sheet[1]*2-sh/2),input:await sharp(input).resize(sw,sh,{fit:'fill'}).png().toBuffer()})
  }
  console.log(num,plan.length,'unused',parts.map((_,i)=>i).filter(i=>i&&!used.has(i)),bottom)
  // Copy RGBA directly. Compositing onto transparent black would round off
  // partially transparent ink at the edges of every sticker.
  const raw={width:1536,height:bottom+3,channels:4}
  const packed=Buffer.alloc(raw.width*raw.height*4)
  for(const {left,top,input} of atlas) {
    const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    for(let row=0;row<info.height;row++) {
      data.copy(packed,((top+row)*raw.width+left)*4,row*info.width*4,(row+1)*info.width*4)
    }
  }
  await sharp(packed,{raw}).webp(lossless).toFile(root+pack.file)
  const backingFile='paper-'+num+'.webp'
  scene.pages[page].paper=backingFile
  // Print a fine die line a few pixels outside the artwork on the backing paper.
  const silhouettes=await sharp({create:{width:w*2,height:h*2,channels:4,background:'#00000000'}})
    .composite(paper).png().toBuffer()
  const mask=await sharp(silhouettes).extractChannel('alpha').threshold(110).raw().toBuffer()
  const rawMask={width:w*2,height:h*2,channels:1}
  const expand=radius=>sharp(mask,{raw:rawMask}).greyscale().erode(radius).raw().toBuffer()
  const inner=await expand(6),outer=await expand(8)
  const line=Buffer.alloc(mask.length*4)
  for(let i=0;i<mask.length;i++) if(outer[i]>inner[i]) line.set([108,42,54,62],4*i)
  assert(line.some(v=>v>0), 'Missing die lines')
  const sheet=await sharp(backing(page,w,h)).composite([{input:line,raw:{...rawMask,channels:4}}]).webp(lossless).toBuffer()
  await writeFile(root+backingFile,sheet)
  await sharp(sheet).composite(paper).png().toFile(out+'sheet-'+num+'.png')
}
for(const [id,label] of groups) {
  const pieces=scene.pieces.filter(p=>p.region===id)
  const box=(i,dim)=>{
    const low=Math.max(0,Math.min(...pieces.map(p=>p.target[i]))-18)
    return [low,Math.min(scene[dim],Math.max(...pieces.map(p=>p.target[i]+p[dim]))+18)-low]
  }
  const [x,width]=box(0,'width'),[y,height]=box(1,'height')
  scene.regions.push({id,label,bounds:{x,y,width,height}})
}
await writeFile('src/picnic/scene.json',JSON.stringify(scene,null,2)+'\n')
await writeFile('src/picnic/atlases.json',JSON.stringify(packs,null,2)+'\n')
const reference=await sharp(base).composite(overlays.sort((a,b)=>a.layer-b.layer).map(({layer,id,...stamp})=>stamp)).webp(lossless).toBuffer()
await writeFile(root+scene.reference,reference)
await sharp(reference).resize(scene.width).webp({quality:87}).toFile(root+scene.cover)
await sharp(reference).resize(scene.width).png().toFile(out+'study.png')

// Measure actual visible ink after all later layers.
const covered=new Uint8Array(scene.width*scene.height*4)
for(const {id,left,top,input} of overlays.reverse()){
  const {data,info:{width}}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let visible=0,total=0
  for(let i=0;i<data.length/4;i++) if(data[i*4+3]>120){
    const at=(top+Math.floor(i/width))*scene.width*2+left+i%width
    total++
    if(!covered[at]) visible++
    covered[at]=1
  }
  assert(visible>0,id)
  if(visible<total*.12) console.log(id,scene.pieces.find(p=>p.id===id).name,Math.round(visible/total*100)+'%')
}
