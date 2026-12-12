import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { emptyCard } from './service-registration.mjs'
import { illustrations } from './service-illustrations.mjs'
import { vectorArt } from './service-fittings.mjs'

const folder='public/service/', source='scripts/service-source/', proof='art-check/service/rebuilt/'
const width=2400, height=1680
const preview=process.argv.includes('--preview')
const {min,max,round,ceil}=Math
const zones=[],pieces=[],pages=[],regions=[],atlases=[],images=new Map()
const originals=await illustrations()
let illustrated=0
const layout=await readFile(source+'layout.txt','utf8')
for(const d of [folder+'pieces/',proof,'src/service/'])await mkdir(d,{recursive:true})
// Ground contacts on a 1600 x 1120 plan. Size = height, -width, or w/h.
// Independent paint depths keep counter glass, occupants and small props in order.
for(const g of layout.trim().split('# ').slice(1)){
  const [title,...lines]=g.trim().split(/\r?\n/)
  const [id,label]=title.split(' ')
  const items=lines.map(line=>{
    const [num,name,cx,bottom,size,depth,parent,reflection]=line.split(/\s+/)
    const [a,b]=size.split('/').map(Number)
    const sprite=originals.get(id+'-'+num)
    const ratio=sprite?sprite.width/sprite.height:1
    return {id:id+'-'+num,name,index:+num-1,region:id,x:+cx,foot:+bottom,
      w:b?a:a<0?-a:a*ratio,h:b?b:a<0?-a/ratio:a,z:+depth,flip:reflection==='flip',
      requires:parent==='-'?[]:parent.split(',').map(p=>id+'-'+p)}
  })
  zones.push({id,label,items})
}
function grip(data,w,h,density){
  const d=new Uint16Array(w*h)
  for(let i=0;i<d.length;i++)if(data[i*4+3]>160)d[i]=1+min(i%w?d[i-1]:0,i>=w?d[i-w]:0)
  let best=0
  for(let i=d.length-1;i>=0;i--)if(d[i]){
    d[i]=min(d[i],1+min(i%w<w-1?d[i+1]:0,i+w<d.length?d[i+w]:0))
    if(d[i]>d[best])best=i
  }
  assert(d[best]>0)
  return [(best%w+.5)/density,((best/w|0)+.5)/density]
}

function worldImage(input,p){
  return sharp(input).resize(p.width*2,p.height*2,{fit:'fill'}).png().toBuffer()
}

// Only floor-standing objects get a contact shadow. Its alpha stays below
// the hit threshold, so the grips and snap outlines follow the drawing.
const onFloor={
  bank:'3 9 11 12 13 14 15 16 17 19 20 21 23',shop:'9 10 11 15 16 22 24 25',
  crossing:'3 4 5 6 10 11 12',booth:'1 2 7 9 14 15 16 17 18',
  road:'1 8 9 12 14 15 16 17',traffic:'3 4 7 8 10 11 12 14',
  watch:'1 4 10 12 13 14 15 21 22',report:'4 5 10 15 16 20 23',
  booth2:'3 8 9 12 23 24',pantry:'3 12 15 17 18 26 30',archive:'8 10 14 19 23 25 28',
  plan:'3 5 13 14 18 22',rest:'1 2 3 9 11 13 14 15 17 20 21 22 25 26',
  hall:'1 6 8 9 13 14 15 16 18 20',desk:'2 3 4 5 7 13 16 17 19 20',
  entry:'1 3 4 5 6 7 8 9 13 15 18 20 21',walk:'4 5 7 9 11 12 13 14 15 16 17 19 20 21 22 23',
  terrace:'3 11 12 14 16 18 19',roof:'2 3 4 5 6 7 8 9 12 13',
  repair:'11 16 19 20 21',alley:'1 3 4 5 8 9 10 11 12 14 15 18',
  ladder:'4 5 9',file:'1 4 5 8 14 15 22',meeting:'1 2 3 9 10 14 15 16 19 20',
  office:'1 5 7 14 15 17 18 19',service:'3 4 5 6 7 8 9 11 13 15 20 21 23 25 27 28',
  photo:'3 4 6 7 8 9 11 16 17',cell:'3 4 5 8 9 10 11 14 15 16',
  exit:'1 3 4 6 7 13 14 15 16 17 18 19 20'
}
function shadow(raw,w,h,pad,extra){
  const width=w+2*pad,height=h+extra
  const result=Buffer.alloc(width*height*4)
  const ground=new Float32Array(width)
  for(let i=0;i<w;i++){
    for(let j=h-1;j>h*.69;j--)if(raw[(j*w+i)*4+3]>100){ground[i+pad]=j;break}
  }
  for(let i=0;i<width;i++){
    let level=0
    for(let k=max(0,i-pad*3);k<=min(width-1,i+pad*3);k++)level=max(level,ground[k]-Math.abs(i-k)*.46)
    for(let j=max(0,Math.floor(level-3*extra));j<min(height,level+extra);j++){
      const d=(j-level)/extra
      let a=0
      for(let k=max(0,i-pad*2);k<=min(width-1,i+pad*2);k++)if(ground[k]>0){
        a=max(a,1-((i-k)/(pad*1.7))**2-((j-ground[k]+extra*.32)/extra)**2)
      }
      if(a<=0||d>1)continue
      const off=(j*width+i)*4
      result.writeUInt32BE(0x26354400+round(a*57),off)
    }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4,dest=(j*width+pad+i)*4
    if(raw[k+3])result.writeUInt32LE(raw.readUInt32LE(k),dest)
  }
  return result
}
async function draw(item,page,sheet){
  const {id,name,region,x,foot,w,h,z,requires}=item
  const sprite=originals.get(id)
  if(sprite)illustrated++
  const grounded=onFloor[region].split(' ').includes(String(item.index+1))
  const artW=max(6,round(w*1.5)),artH=max(6,round(h*1.5))
  const pad=grounded?min(8,ceil(artW*.12)):0
  const extra=grounded?min(7,ceil(artH*.07)):0
  const wide=artW+2*pad,high=artH+extra
  const density=preview?1:max(2,min(25,round((sprite?max(sprite.width,sprite.height):240)/max(artW,artH))))
  const pw=wide*density,ph=high*density
  const target=[min(width-wide,max(0,round(x*1.5-wide/2))),min(height-high,max(0,round(foot*1.5-artH)))]
  const p={id,name,image:'pieces/'+id+'.png',layer:round(z*1000)+pieces.length,target,
    width:wide,height:high,density,page,sheet,region,requires,tolerance:6}
  assert(target.every(Number.isFinite)&&Number.isFinite(p.layer),id)
  const sw=artW*density,sh=artH*density
  const input=sprite?sharp(sprite.rgba,{raw:{width:sprite.width,height:sprite.height,channels:4}})
    .resize(sw,sh,{fit:'contain',background:'#00000000'}):sharp(vectorArt(item,sw,sh))
  const art=await input.flop(item.flip).ensureAlpha().raw().toBuffer()
  const raw=grounded?shadow(art,sw,sh,pad*density,extra*density):art
  if(preview){images.set(id,{raw});return p}
  const pick=grip(raw,pw,ph,density)
  p.pick=pick
  p.anchor=pick
  const png=await sharp(raw,{raw:{width:pw,height:ph,channels:4}}).png().toBuffer()
  await writeFile(folder+p.image,png)
  images.set(id,{raw,png,pw,ph})
  return p
}

async function pack(key,batch){
  const parts={},tiles=[]
  let x=3,y=3,rowHeight=0,aw=0
  for(const {id} of batch.slice().sort((a,b)=>images.get(b.id).ph-images.get(a.id).ph)){
    const {raw,pw,ph}=images.get(id)
    if(x+pw+3>2048){x=3;y+=rowHeight+6;rowHeight=0}
    parts[id]=[x,y]
    tiles.push({input:raw,raw:{width:pw,height:ph,channels:4},left:x,top:y})
    x+=pw+6
    rowHeight=max(rowHeight,ph)
    aw=max(aw,x)
  }
  const file='v3-'+key+'.webp'
  // Copy straight RGBA so the atlas preserves the antialiased edge colours.
  const ah=y+rowHeight+3,buffer=Buffer.alloc(aw*ah*4)
  for(const {input,raw,left,top} of tiles)for(let row=0;row<raw.height;row++){
    const stride=raw.width*4
    input.copy(buffer,((top+row)*aw+left)*4,row*stride,(row+1)*stride)
  }
  await sharp(buffer,{raw:{width:aw,height:ah,channels:4}}).webp({lossless:true,effort:2}).toFile(folder+file)
  atlases.push({file,parts})
}

for(const {id,label,items} of zones){
  const count=ceil(items.length/16)
  const here=[]
  for(let part=0;part<count;part++){
    const batch=items.slice(round(part*items.length/count),round((part+1)*items.length/count))
    const key=id+'-'+(part+1),page=pages.length
    pages.push({id:key,label:label+(count===1?'':part?' · 下':' · 上'),region:id,width:600,height:420})
    const cols=batch.length>16?5:4,rows=ceil(batch.length/cols)
    const dx=600/cols,dy=420/rows
    for(const [i,item] of batch.entries()){
      const p=await draw(item,page,[(i%cols+.5)*dx,((i/cols|0)+.5)*dy])
      p.sheet.push(+min((dx-22)/p.width,(dy-17)/p.height).toFixed(5))
      pieces.push(p)
      here.push(p)
    }
    if(!preview)await pack(key,batch)
  }
  const x=min(...here.map(p=>p.target[0]))-24, y=min(...here.map(p=>p.target[1]))-24
  const w=max(...here.map(p=>p.target[0]+p.width))-x+24,h=max(...here.map(p=>p.target[1]+p.height))-y+24
  regions.push({id,label,bounds:{x,y,width:w,height:h}})
}

if(preview) {
  const cover=new Uint16Array(width*height)
  const queue=pieces.slice().sort((a,b)=>b.layer-a.layer)
  const stats=[]
  for(const [i,p] of queue.entries()){
    const data=images.get(p.id).raw
    let seen=0,count=0,heads=0,visible=0
    const covered=new Set()
    for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){
      if(data[(y*p.width+x)*4+3]<100)continue
      const at=(p.target[1]+y)*width+p.target[0]+x
      count++
      const head=y<p.height*.26
      if(head)heads++
      const id=cover[at]
      if(id>0)covered.add(queue[id-1].id)
      else{cover[at]=i+1;seen++;if(head)visible++}
    }
    if(seen/count<.68||visible/heads<.68)stats.push([p.id,p.name,Math.round(seen*100/count),Math.round(visible*100/heads),...covered].join(' '))
  }
  await writeFile(proof+'issues.txt',stats.join('\n'))
  const rgb={width,height,channels:3}
  const base=await emptyCard(source+'empty.png',width,height)
  const layers=pieces.slice().sort((a,b)=>a.layer-b.layer).map(p=>({
    input:images.get(p.id).raw,raw:{width:p.width,height:p.height,channels:4},left:p.target[0],top:p.target[1]
  }))
  await sharp(base,{raw:rgb}).composite(layers).resize(width).png({compressionLevel:1}).toFile(proof+'review.png')
  await sharp(proof+'review.png').resize(1600).png().toFile(proof+'small.png')
  process.exit(0)
}
assert.equal(pieces.length,378)
for(const p of pieces)for(const parent of p.requires)assert(pieces.findIndex(q=>q.id===parent)>=0 && pieces.findIndex(q=>q.id===parent)<pieces.indexOf(p),p.id+" needs "+parent)
const scene={id:'service',name:'乐意效劳',version:3,width,height,cover:'cover.webp',reference:'reference.webp',base:'base.webp',regions,pages,pieces}
const rgb={width:width*2,height:height*2,channels:3}
const base=await emptyCard(source+'empty.png',rgb.width,rgb.height)
await sharp(base,{raw:rgb}).webp({lossless:true,effort:2}).toFile(folder+scene.base)
const layers=[]
for(const p of pieces.slice().sort((a,b)=>a.layer-b.layer)){
  layers.push({input:await worldImage(images.get(p.id).png,p),left:p.target[0]*2,top:p.target[1]*2})
}
const completed=await sharp(base,{raw:rgb}).composite(layers).png().toBuffer()
await sharp(completed).webp({lossless:true,effort:2}).toFile(folder+scene.reference)
await sharp(completed).resize(width).webp({quality:91}).toFile(folder+scene.cover)
await sharp(completed).resize(1600).png().toFile(proof+'scene.png')
await writeFile(proof+'composite.png',completed)
for(const [name,data] of Object.entries({scene,atlases}))await writeFile('src/service/'+name+'.json',JSON.stringify(data,null,2)+'\n')
console.log(pieces.length+' pieces, '+illustrated+' illustrated, '+(pieces.length-illustrated)+' vector, '+pages.length+' pages')
