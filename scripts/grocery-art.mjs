import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { artwork, height, pages, regions, width } from './grocery-plan.mjs'
import { corner } from './grocery-shop.mjs'
import { entranceBackdrop } from './grocery-storefront.mjs'
import { peopleStickers } from './grocery-people.mjs'
import { repaintCatalog } from './grocery-printed.mjs'
import { at, g, motifText, p, r, raster, repeat, shadow, sprig } from './grocery-illustration.mjs'

const assets = new URL('../public/grocery/', import.meta.url)
const config = new URL('../src/grocery/', import.meta.url)
const exports = new URL('../art-check/grocery/', import.meta.url)
const original = '巷口杂货铺·周末到货'
const baseFile = 'base.webp'
const referenceFile = 'reference.webp'
const renderScale = 2
const seam = 9
const { data: paper, info: paperSize } = await sharp(await readFile(new URL('./grocery-source/paper.webp',import.meta.url)))
  .greyscale().raw().toBuffer({resolveWithObject:true})

function layout(entries, page, multiplier) {
  const paper = {x:18,y:19,w:page.width-36,h:page.height-36}
  const boxes = entries.map(({piece}) => {
    const longest = Math.max(piece.width,piece.height)
    const size = (piece.size==='large'?Math.min(224,Math.max(102,longest*.69)):
      piece.size==='small'?Math.max(59,longest):Math.min(116,Math.max(78,longest*.91))) * multiplier
    const scale = size/longest
    return {piece, scale, w:Math.ceil(piece.width*scale)+seam, h:Math.ceil(piece.height*scale)+seam}
  }).sort((a,b)=>b.w*b.h-a.w*a.h)
  let free=[paper]
  const result=[]
  const right=q=>q.x+q.w, bottom=q=>q.y+q.h
  for(const item of boxes) {
    const fits=free.filter(q=>q.w>=item.w && q.h>=item.h)
    fits.sort((a,b)=>Math.min(a.w-item.w,a.h-item.h)-Math.min(b.w-item.w,b.h-item.h) ||
      (a.y*.8+a.x*.2)-(b.y*.8+b.x*.2))
    if (!fits.length) return
    const {x,y}=fits[0]
    const used={x,y,w:item.w,h:item.h}
    result.push({item,used})
    free=free.flatMap(q=>{
      if(right(q)<=x || bottom(q)<=y || q.x>=right(used) || q.y>=bottom(used)) return [q]
      const keep=[]
      if(x>q.x) keep.push({...q,w:x-q.x})
      if(y>q.y) keep.push({...q,h:y-q.y})
      if(right(used)<right(q)) keep.push({...q,x:right(used),w:right(q)-right(used)})
      if(bottom(used)<bottom(q)) keep.push({...q,y:bottom(used),h:bottom(q)-bottom(used)})
      return keep
    })
    free=free.filter((q,i)=>!free.some((s,j)=>i!==j && s.x<=q.x && s.y<=q.y && right(s)>=right(q) &&
      bottom(s)>=bottom(q) && (s.w*s.h>q.w*q.h || j<i)))
  }
  return result
}

function assignPage(page,index) {
  const entries=artwork.filter(({piece})=>piece.page===index)
  let packed
  for(let factor=1.47;factor>=.64&&!packed;factor-=.014) packed=layout(entries,page,factor)
  assert(packed, 'Sheet cannot be laid out '+page.id)
  const right=Math.max(...packed.map(({used})=>used.x+used.w))
  const bottom=Math.max(...packed.map(({used})=>used.y+used.h))
  const left=Math.min(...packed.map(({used})=>used.x))
  const top=Math.min(...packed.map(({used})=>used.y))
  const offsetX=(page.width-right-left)/2,offsetY=(page.height-bottom-top)/2
  for(const {item:{piece,scale},used} of packed) {
    const round=n=>Number(n.toFixed(4))
    piece.sheet=[round(used.x+used.w/2+offsetX),round(used.y+used.h/2+offsetY),round(scale)]
  }
}

async function writePiece(entry) {
  const { piece, art, pickAt=[.5,.53] }=entry
  let img=entry.bitmap ?? raster(piece.width,piece.height,art)
  const {data,info}=await sharp(img).raw().toBuffer({resolveWithObject:true})
  // Work on colour channels alone so the surface grain never fills a die-cut or a glass opening.
  if (piece.size === 'large' && !entry.bitmap) {
    for (let y=0;y<info.height;y++) for(let x=0;x<info.width;x++) {
      const pixel=(y*info.width+x)*4
      if (data[pixel+3]<200) continue
      const grainIndex=((y+piece.target[1])%paperSize.height)*paperSize.width+(x+piece.target[0])%paperSize.width
      const variation=Math.round((paper[grainIndex]-124)/25)
      for(let channel=0;channel<3;channel++) data[pixel+channel]=Math.min(255,Math.max(0,data[pixel+channel]+variation))
    }
    img=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png().toBuffer()
  }
  let pick, best=Infinity
  for(let y=1;y<piece.height-1;y++) for(let x=1;x<piece.width-1;x++) {
    const alpha=(dx,dy)=>data[((y+dy)*2*info.width+(x+dx)*2)*4+3]
    if(alpha(0,0)<225) continue
    const cost=(x-pickAt[0]*piece.width)**2+(y-pickAt[1]*piece.height)**2+
      [[-1,0],[1,0],[0,-1],[0,1]].filter(([dx,dy])=>alpha(dx,dy)<150).length*12
    if(cost<best) { best=cost;pick=[x,y] }
  }
  assert(pick,'No opaque grip on '+piece.id)
  piece.pick=pick
  entry.image=img
  await writeFile(new URL(piece.image,assets),img)
}

async function blend(entries, background) {
  return sharp(background).composite(entries.map(({piece,image})=>({
    input:image,left:piece.target[0]*renderScale,top:piece.target[1]*renderScale,
  }))).png().toBuffer()
}

const sheetWidth=660, sheetHeight=510
async function printPage(page,index) {
  const spots=artwork.filter(({piece})=>piece.page===index)
  const background=raster(sheetWidth,sheetHeight,
    r(0,0,sheetWidth,sheetHeight,'#fbefd8','none',0,0)+
    r(8,8,644,494,'none',page.color,1.25,16)+r(16,15,628,36,page.color,'none',0,8)+
    at(0,51,repeat(18,j=>p('M24 '+(17+j*23)+'h612','none','#d4bea0',.8,'opacity=".36"')))+
    at(39,33,sprig(0,0,'#f6e7c0',index))+motifText(333,38,16,
      ['STOREFRONT','BISCUITS / BACK ROW','BISCUITS / FRONT ROW','PANTRY','COLD CASE / FITTINGS','COLD CASE / DOORS',
        'STATIONERY / SHOPPER','WEEKEND PROMOTIONS','CHECKOUT / WRAPPING','CHECKOUT / CLERK','DELIVERY / CREW','DELIVERY / OPEN BOX'][index],
      '#fff0cf','letter-spacing="1.6"')+
    motifText(613,38,14,String(index+1).padStart(2,'0'),'#fff0cf')+
    motifText(77,38,9,String(spots.length)+' PCS','#fff0cf'),2)
  const sprites=await Promise.all(spots.map(async({piece,image})=>{
    const [x,y,scale]=piece.sheet, w=Math.round(piece.width*scale*2),h=Math.round(piece.height*scale*2)
    return {input:await sharp(image).resize(w,h,{fit:'fill'}).png().toBuffer(),
      left:Math.round(x*2-w/2),top:Math.round((y+46)*2-h/2)}
  }))
  const png=await sharp(background).composite(sprites).png().toBuffer()
  await writeFile(new URL(`sheet-${String(index+1).padStart(2,'0')}.webp`,exports),await sharp(png).webp({quality:91}).toBuffer())
  return png
}

await Promise.all([new URL('pieces/',assets),config,exports].map(folder=>mkdir(folder,{recursive:true})))
await repaintCatalog(artwork)
for (const entry of await peopleStickers()) {
  entry.piece.region=pages[entry.piece.page].region
  artwork.push(entry)
}
for (const region of regions) {
  const pieces=artwork.map(item=>item.piece).filter(piece=>piece.region===region.id)
  const x=Math.max(0,Math.min(...pieces.map(piece=>piece.target[0]))-15)
  const y=Math.max(0,Math.min(...pieces.map(piece=>piece.target[1]))-15)
  const right=Math.min(width,Math.max(...pieces.map(piece=>piece.target[0]+piece.width))+15)
  const bottom=Math.min(height,Math.max(...pieces.map(piece=>piece.target[1]+piece.height))+15)
  region.bounds={x,y,width:right-x,height:bottom-y}
}
pages.forEach(assignPage)
for (const entry of artwork) await writePiece(entry)
const sorted=[...artwork].sort((a,b)=>a.piece.layer-b.piece.layer)
const rawRoom=await readFile(new URL('./grocery-source/store-room.webp',import.meta.url))
const structure=new Set(['candy-shelf','grain-shelf','fridge-shell','peg-wall','island-crate-0','island-crate-1',
  'island-crate-2','front-counter','packing-table','delivery-cart','store-entry'])
const markings=artwork.filter(({piece})=>structure.has(piece.id)).map(({piece})=>{
  const [x,y]=piece.target,w=piece.width,bottom=y+piece.height-8
  return shadow(x+w*.48,bottom,w*.52,24)+corner(x+11,bottom)+corner(x+w-20,bottom,-1)
}).join('')
const printed=raster(width,height,markings+g(entranceBackdrop(),'translate(-85 -639) scale(1.28 1.45)'))
const base=await sharp(rawRoom).resize(width*renderScale,height*renderScale,{fit:'fill'})
  .composite([{input:printed}]).webp({quality:88,effort:5}).toBuffer()
await writeFile(new URL(baseFile,assets),base)
const reference=await blend(sorted,base)
await writeFile(new URL(referenceFile,assets),await sharp(reference).webp({lossless:true,effort:4}).toBuffer())
const scene={id:'grocery',version:4,name:original,width,height,cover:'cover.webp',base:baseFile,reference:referenceFile,
  regions,pages,pieces:artwork.map(({piece})=>piece)}
await writeFile(new URL('scene.json',config),JSON.stringify(scene,null,2)+'\n')

const cropped=[
  ['04-cold-case.webp',{left:1198,top:218,width:351,height:480}],
  ['05-delivery.webp',{left:742,top:890,width:707,height:650}],
  ['08-storefront.webp',{left:14,top:817,width:720,height:943}],
  ['09-busy-interior.webp',{left:595,top:217,width:1500,height:1328}],
]
for(const [file,rect] of cropped)
  await writeFile(new URL(file,exports),await sharp(reference).extract(Object.fromEntries(Object.entries(rect).map(([k,v])=>[k,v*2])))
    .webp({quality:94}).toBuffer())
const doorway=new Set(['side-shop','threshold','store-entry','store-door-left','store-door-right','store-sign'])
const streetProof=await blend(sorted.filter(({piece})=>doorway.has(piece.id)),base)
await writeFile(new URL('10-storefront-before-awning.webp',exports),await sharp(streetProof)
  .extract({left:28,top:1634,width:1440,height:1886}).webp({quality:94}).toBuffer())
const picked=new Set(artwork.filter(({piece})=>[0,1,4].includes(piece.page)).map(({piece})=>piece.id))
for(const id of ['candy-front-2-1','candy-front-2-2','candy-front-2-3','candy-open-lid','candy-scoop','candy-sugar-tag',
  'delivery-cart','delivery-crate','soda-crate','stock-pallet','delivery-box','delivery-bottles','front-counter','packing-table',
  'cash-b-0','cash-b-1','fridge-front-1-1','fridge-front-1-2','fridge-front-1-3','fridge-front-1-4']) picked.add(id)
assert.equal(picked.size,80)
for(const {piece} of artwork) if(picked.has(piece.id)) assert(piece.requires.every(id=>picked.has(id)),piece.id)
const midway=await blend(sorted.filter(({piece})=>picked.has(piece.id)),base)
const prints=await Promise.all([
  ...[[reference,'01-complete.webp'],[base,'02-empty-board.webp'],[midway,'03-in-progress-80-of-240.webp']]
    .map(async([img,name])=>writeFile(new URL(name,exports),await sharp(img).resize(2160).webp({quality:93}).toBuffer())),
  ...pages.map(printPage),
])
const combined=await Promise.all(prints.slice(3).map(async(input,i)=>({
  input:await sharp(input).resize(570).png().toBuffer(),left:22+(i%3)*588,top:22+Math.floor(i/3)*456,
})))
const overview=await sharp({create:{width:1790,height:1830,channels:3,background:'#ddc7a7'}}).composite(combined)
  .webp({quality:91}).toBuffer()
await writeFile(new URL('06-all-12-sheets.webp',exports),overview)
console.log(`${original}：${artwork.length} 片，${pages.length} 页。半成品 ${picked.size} 片。`)
for (const region of regions) console.log(`${region.label}：${scene.pieces.filter(piece=>piece.region===region.id).length} 片`)
