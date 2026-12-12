import assert from 'node:assert/strict'
import sharp from 'sharp'
import {resource} from './schema.mjs'

export async function writeAtlas(file,width,height,tiles,effort=4) {
  assert(width<=8192 && height<=8192,'图集超过 8192，请拆页 '+file)
  const pixels=Buffer.alloc(width*height*4)
  for(const {left,top,input,raw} of tiles){
    const {data,info}=raw?{data:input,info:raw}:await sharp(input).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
    assert(left>=0 && top>=0 && left+info.width<=width && top+info.height<=height,'图集越界 '+file)
    const stride=info.width*4
    for(let y=0;y<info.height;y++)data.copy(pixels,((top+y)*width+left)*4,y*stride,(y+1)*stride)
  }
  await sharp(pixels,{raw:{width,height,channels:4}}).webp({lossless:true,effort}).toFile(file)
}
export function shelves(pieces,limit=4096){
  const parts=Object.create(null)
  let x=2,y=2,row=0,width=0
  for(const p of [...pieces].sort((a,b)=>b.height*(b.density??2)-a.height*(a.density??2))){
    const w=p.width*(p.density??2), h=p.height*(p.density??2)
    if(w+4>limit)return
    if(x+w+2>limit){x=2;y+=row+4;row=0}
    parts[p.id]=[x,y]
    row=Math.max(row,h)
    width=Math.max(width,x+w+2)
    x+=w+4
  }
  if(y+row+2<=8192)return {parts,width,height:y+row+2}
}
export async function pack(scene,root,limit){
  const packs=[]
  for(const [page,spec] of scene.pages.entries()){
    const pieces=scene.pieces.filter(p=>p.page===page)
    const layout=shelves(pieces,limit)
    assert(layout && pieces.length,spec.id+' 空页或超过图集上限，请拆页')
    const {parts,width,height}=layout
    const file='sheet-'+spec.id+'.webp'
    await writeAtlas(resource(root,file),width,height,pieces.map(p=>({
      input:resource(root,p.image),left:parts[p.id][0],top:parts[p.id][1]
    })))
    packs.push({file,parts})
  }
  return packs
}
