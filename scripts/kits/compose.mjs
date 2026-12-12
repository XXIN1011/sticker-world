import sharp from 'sharp'
import {resource} from './schema.mjs'

export async function compose(scene,root,tiles) {
  const overlays=[],s=scene.boardScale??2
  for(const p of [...scene.pieces].sort((a,b)=>a.layer-b.layer)){
    let input=tiles?.get(p.id)??resource(root,p.image)
    if((p.density??2)!==s)input=await sharp(input).resize(p.width*s,p.height*s,{fit:'fill'}).png().toBuffer()
    overlays.push({input,left:p.target[0]*s,top:p.target[1]*s})
  }
  return sharp(resource(root,scene.base)).composite(overlays).png().toBuffer()
}
