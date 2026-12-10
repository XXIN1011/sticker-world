import { readFile } from 'node:fs/promises'
import sharp from 'sharp'
import { at, goods, shadow } from './grocery-illustration.mjs'

const source = new URL('./grocery-source/', import.meta.url)

async function cutCells(file, columns, rows) {
  const plate = await readFile(new URL(file, source))
  const {width,height,hasAlpha} = await sharp(plate).metadata()
  if (!hasAlpha) throw new Error('Missing cutout transparency in ' + file)
  return Promise.all(Array.from({length:columns*rows},async (_,i)=>{
    const x=i%columns,y=Math.floor(i/columns)
    const left=Math.floor(x*width/columns),top=Math.floor(y*height/rows)
    const {data,info}=await sharp(plate).extract({left,top,width:Math.floor((x+1)*width/columns)-left,
      height:Math.floor((y+1)*height/rows)-top}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    let minX=info.width,minY=info.height,maxX=-1,maxY=-1
    for (let j=0;j<info.height;j++) for (let k=0;k<info.width;k++) {
      if (data[(j*info.width+k)*4+3]<80) continue
      minX=Math.min(minX,k); minY=Math.min(minY,j); maxX=Math.max(maxX,k); maxY=Math.max(maxY,j)
    }
    if (maxX-minX<12||maxY-minY<12) throw new Error(`Empty cutout ${file} / ${i+1}`)
    const x0=Math.max(0,minX-2), y0=Math.max(0,minY-2)
    return sharp(data,{raw:info}).extract({left:x0,top:y0,width:Math.min(info.width-1,maxX+2)-x0+1,
      height:Math.min(info.height-1,maxY+2)-y0+1}).resize(280,280,{fit:'inside',withoutEnlargement:true}).png().toBuffer()
  }))
}
const ink=(png,x,y,width,height,opacity=1)=>`<image x="${x}" y="${y}" width="${width}" height="${height}" opacity="${opacity}" preserveAspectRatio="xMidYMax meet" href="data:image/png;base64,${png.toString('base64')}"/>`

export async function repaintCatalog(artwork) {
  const [candy,pantry,accents,fruits,drinks]=await Promise.all([
    cutCells('candy-catalog.webp',4,4),cutCells('pantry-catalog.webp',4,4),
    cutCells('shop-accents.webp',3,2),cutCells('produce-catalog.webp',3,1),
    cutCells('drinks-catalog.webp',3,2),
  ])
  const candyIds=['candy-rear-1-1','candy-rear-1-2','candy-rear-1-3','candy-rear-1-4',
    'candy-front-1-1','candy-front-1-2','candy-rear-2-3','candy-rear-2-4',
    'candy-front-1-3','candy-rear-3-1','candy-front-2-4','candy-front-3-1',
    'candy-rear-4-1','candy-rear-4-3','candy-rear-3-4','candy-front-4-4']
  const pantryIds=['dry-1-2','dry-1-3','dry-1-4','dry-3-3',
    'dry-2-2','dry-2-3','dry-2-1','dry-2-4','dry-3-1','dry-3-2',null,'dry-3-4',
    'dry-4-1','dry-4-2','dry-4-3','dry-4-4']
  const index=new Map(artwork.map(item=>[item.piece.id,item]))
  function substitute(id, image, grip=.52) {
    const item=index.get(id)
    const {width:w,height:h}=item.piece
    item.art=shadow(w*.52,h*.92,w*.46,Math.max(2,h*.1))+ink(image,1,0,w-2,h*.94)
    item.pickAt=[.5,grip]
  }
  for(const [ids,pictures] of [[candyIds,candy],[pantryIds,pantry]]) ids.forEach((id,i)=>{if(id) substitute(id,pictures[i])})
  for(const [i,id] of ['offer-0','offer-1','offer-2'].entries()) substitute(id,fruits[i],.67)
  substitute('plant-by-door',accents[5],.74)
  substitute('cash-a-13',accents[4],.69)
  const drinkRows=[
    ['fridge-back-1-1','一排红盖莓果小玻璃罐',74,38,0],
    ['fridge-back-1-4','一排淡色乳饮纸盒',70,46,4],
    ['fridge-back-2-1','一排绿瓶柠檬汽水',76,43,1],
    ['fridge-back-2-4','一排瓶装橙汁',71,45,5],
    ['fridge-back-3-1','一排琥珀色橙味汽水',78,43,2],
    ['fridge-back-4-3','一排矮罐果味汽水',76,37,3],
  ]
  for (const [id,name,width,height,artIndex] of drinkRows) {
    const {piece}=index.get(id)
    piece.target[0]=Math.max(1254,piece.target[0]-Math.round((width-piece.width)/2))
    piece.target[1]+=piece.height-height
    Object.assign(piece,{name,width,height,anchor:[Math.floor(width/2),height-5],size:'medium'})
    substitute(id,drinks[artIndex],.66)
  }

  // Back facings are printed on each shelf body. The main stock above them
  // stays individually peelable and gives each shelf two readable depths.
  for (const [id,palette,levels,sequence] of [
    ['candy-shelf',candy,[60,116,172,227],[[1,3,0,7,6],[0,2,7,4,10],[9,11,4,8,2],[12,13,14,6,15]]],
    ['grain-shelf',pantry,[62,118,174,231],[[0,1,2,3,10],[4,5,6,7,8],[7,8,9,10,11],[12,13,14,15]]],
  ]) {
    const item=index.get(id),{width,height}=item.piece
    for (const [row,y] of levels.entries()) {
      const count=row===3&&id==='grain-shelf'?8:10
      for(let col=0;col<count;col++) {
        const slot=(width-77)/count
        const h=height/8.7+(col%3-1)*3
        const picture=palette[sequence[row][(col+row)%sequence[row].length]]
        item.art+=ink(picture,29+col*slot,y*item.layout.sy+item.layout.shelfTop-h-12,slot-3,h,.82)
      }
    }
  }
  for(const [id,top] of [
    ['candy-shelf',[[accents[3],211,43,84,57],[accents[0],307,0,151,112]]],
    ['grain-shelf',[[accents[1],59,8,129,80],[pantry[15],213,31,54,53],[accents[2],274,30,104,60]]],
    ['fridge-shell',[[accents[3],40,19,83,56],[pantry[5],129,36,32,39],[accents[5],180,6,87,74]]],
  ]) {
    const item=index.get(id)
    for (const [picture,x,y,w,h] of top) item.art+=ink(picture,x,y,w,h)
  }
}

export function windowMerchandise(width,height) {
  const art=[['carton',0],['carton',4],['jar',3],['tin',2],['packet',1],['jar',0]]
  return art.map(([kind,tone],i)=>at(i%3*width/3,Math.floor(i/3)*height/2,goods(kind,width/3-3,height/2-4,tone))).join('')
}
