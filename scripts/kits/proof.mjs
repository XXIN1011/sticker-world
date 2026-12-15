import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {resource,safe,json} from './schema.mjs'
export async function proof({scene,root,report,paperColor},tiles) {
  const link=file=>path.relative(report,resource(root,file)).replaceAll('\\','/')
  const {width,height,pieces}=scene
  let html=`<!doctype html><meta charset="utf-8"><title>${scene.name} · 校样</title>
  <style>body{font:16px system-ui;background:#eee;color:#234}img{max-width:100%}a{display:block}
  article{display:flex;gap:10px;flex-wrap:wrap}figure{margin:8px}figure img{background:white;max-width:none}
  figure img+img{background:#111}figure img:hover{transform:scale(2);position:relative;z-index:1}</style>
  <h1>${scene.name}</h1><a href="quality.json">遮挡、拾取与对照报告</a>${fs.existsSync(report+'/diff.png')?'<a href="diff.png">独立对照差异</a>':''}`
  const show=(label,file)=>{html+=`<h2>${label}</h2><a href="${file}"><img src="${file}"></a>`}
  show('空底卡',link(scene.base))
  show('图集合成','composite.png')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width*2}" height="${height*2}" viewBox="0 0 ${width} ${height}">${pieces.map(p=>`<g transform="translate(${p.target.join(' ')})"><rect width="${p.width}" height="${p.height}" fill="none" stroke="#be1b42"/><text y="10" font-size="10" fill="#fff" stroke="#111" stroke-width="2" paint-order="stroke">${p.id}</text></g>`).join('')}</svg>`
  await sharp(report+'/composite.png').resize(width*2,height*2).composite([{input:Buffer.from(svg)}]).png().toFile(report+'/targets.png')
  show('目标 ID','targets.png')
  for(const [i,page] of scene.pages.entries()){
    const w=page.width*2,h=page.height*2
    const paper=page.paper?sharp(resource(root,page.paper)).resize(w,h):sharp({create:{width:w,height:h,channels:3,background:paperColor??'#fcf3e1'}})
    const overlays=[]
    for(const p of pieces.filter(p=>p.page===i)){
      const [x,y,s]=p.sheet,pw=Math.max(1,Math.round(p.width*s*2)),ph=Math.max(1,Math.round(p.height*s*2))
      overlays.push({left:Math.round(x*2-pw/2),top:Math.round(y*2-ph/2),input:await sharp(tiles.get(p.id)).resize(pw,ph,{fit:'fill'}).png().toBuffer()})
    }
    const file='page-'+page.id+'.png'
    await paper.composite(overlays).png().toFile(report+'/'+file)
    show(page.label,file)
  }
  html+='<h2>原尺寸黑白底 · 悬停放大，点击打开原图</h2><article>'
  const {review,pieces:rows}=json(report+'/quality.json')
  const lookup=new Map(rows.map(row=>[row.id,row]))
  const priority=new Map([...review.changed,...review.pending,...review.accepted].map((id,i)=>[id,i]))
  for(const p of [...pieces].sort((a,b)=>(priority.get(a.id)??Infinity)-(priority.get(b.id)??Infinity))){
    const row=lookup.get(p.id)
    const status={changed:'有变化',pending:'待复核',accepted:'已记录'}[row.review]
    const file=link(p.image)
    html+=`<figure><figcaption>${p.id} ${p.name} ${status?status+' · '+row.warnings.join('、'):''}</figcaption><a href="${file}"><img loading="lazy" src="${file}"><img loading="lazy" src="${file}"></a></figure>`
  }
  fs.writeFileSync(safe(report+'/index.html'),html+'</article>')
  console.log(path.resolve(report,'index.html'))
}
