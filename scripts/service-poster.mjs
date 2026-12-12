import sharp from 'sharp'
import { Resvg } from '@resvg/resvg-js'
import { writeFile, mkdir } from 'node:fs/promises'
import scene from '../src/service/scene.json' with { type:'json' }

const root='public/service/', out='art-check/service/'
await mkdir(out+'rebuilt/',{recursive:true})
const { pieces }=scene
const png=(width,height,background)=>sharp({create:{width,height,background,channels:3}})
const position=(input,left,top)=>({input,left,top})
const svg=(width,height,content)=>new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="Microsoft YaHei, Arial">${content}</svg>`).render().asPng()
async function page(group,columns,size,filename) {
  const rows=Math.ceil(group.length/columns)
  const margin=20
  const w=columns*size+2*margin,h=rows*size+2*margin
  const layers=[]
  for(const [i,p] of group.entries()){
    const {data,info}=await sharp(root+p.image).resize(size-16,size-16,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true})
    layers.push(position(data,margin+i%columns*size+Math.round((size-info.width)/2),margin+Math.floor(i/columns)*size+Math.round((size-info.height)/2)))
  }
  await png(w,h,'#fffefb').composite(layers).png().toFile(out+filename+'.png')
}
await sharp(root+scene.base).png().toFile(out+'base.png')
await sharp(root+scene.reference).png().toFile(out+'composite.png')
await page(pieces.filter(p=>p.page===1),4,320,'rebuilt/bank')
await page(pieces.slice(0,126),14,270,'sheet-1')
await page(pieces.slice(126,252),14,270,'sheet-2')
await page(pieces.slice(252),14,270,'sheet-3')
const w=4292,h=4292
const border=svg(w,h,`<rect width="100%" height="100%" fill="#89a8d3"/>
  <defs><pattern id="grid" patternUnits="userSpaceOnUse" width="208" height="120"><path d="M0 60L104 0 208 60 104 120Z M104 0V120" stroke="#b2c9e5" stroke-width="2" fill="none"/></pattern></defs>
  <rect width="100%" height="100%" fill="url(#grid)"/>
  <g fill="#fcfdff" font-weight="700"><text x="120" y="302" font-size="246" letter-spacing="5" font-family="Arial">SCENE STICKERS</text>
  <text x="4168" y="211" font-size="164" text-anchor="end">《乐意效劳》</text>
  <text x="4125" y="340" font-size="65" text-anchor="end" letter-spacing="5">378 枚贴纸　／　29 个区域　／　全景图</text></g>
  <rect x="112" y="432" width="4068" height="2900" fill="white"/>
  ${['空白底卡','贴纸  001 – 126','贴纸  127 – 252','贴纸  253 – 378'].map((title,i)=>`<text x="${112+i*1024}" y="3460" font-size="60" fill="white" font-weight="700">${title}</text>`).join('')}
  `)
const layout=[position(await sharp(out+'composite.png').resize(3972).png().toBuffer(),160,492)]
for(const [i,f] of ['base','sheet-1','sheet-2','sheet-3'].entries()){
  const input=await sharp(out+f+'.png').resize(988).extend({top:5,bottom:5,left:5,right:5,background:'white'}).png().toBuffer()
  layout.push(position(input,112+i*1024,3498))
}
await sharp(border).composite(layout).removeAlpha().png().toFile(out+'poster.png')
await sharp(out+'poster.png').resize(1440).png().toFile(out+'preview.png')
const csv=['序号,区域,名称,页码,文件,左,上,宽,高,图层',...pieces.map((p,i)=>[i+1,scene.regions.find(r=>r.id===p.region).label,p.name,p.page+1,p.image,p.target[0]*2,p.target[1]*2,p.width*2,p.height*2,p.layer].join(','))]
await writeFile(out+'placement.csv','\ufeff'+csv.join('\r\n'))
await writeFile(out+'说明.txt','\ufeff乐意效劳 · 街区重排版\r\n\r\nposter.png 是总览，composite.png 是完整场景，base.png 是空白底卡。\r\nsheet-1 至 sheet-3 按编号顺序展示 378 枚贴纸。pieces 文件夹内是独立透明 PNG。\r\n贴纸保留较高分辨率，复原时请按 placement.csv 的宽高缩放，在底卡左上角为原点的坐标系内，按图层数值从小到大放置。所有坐标和尺寸均以像素计。\r\n插画依据提供的海报重新绘制，人物、细节与分件有所调整。\r\n')
