import sharp from 'sharp'
import scene from '../src/service/scene.json' with {type:'json'}
const cover=new Uint16Array(scene.width*scene.height*4)
const queue=scene.pieces.slice().sort((a,b)=>b.layer-a.layer)
const ratios=[]
for(const [i,p] of queue.entries()){
  const w=p.width*2,h=p.height*2
  const img=await sharp('public/service/'+p.image).resize(w,h,{fit:'fill'}).extractChannel(3).raw().toBuffer()
  const by=new Map()
  let s=0,seen=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(img[y*w+x]<110)continue
    s++
    const at=(p.target[1]*2+y)*scene.width*2+p.target[0]*2+x
    const top=cover[at]
    if(top>0)by.set(queue[top-1].id,(by.get(queue[top-1].id)||0)+1)
    else{cover[at]=i+1;seen++}
  }
  ratios.push({p,visible:seen/s,over:[...by].sort((a,b)=>b[1]-a[1]).map(x=>x[0])})
}
for(const {p,visible,over} of ratios.sort((a,b)=>a.visible-b.visible))
  if(visible<.33)console.log(p.id,p.name,Math.round(visible*100),over.slice(0,3).join(','))
if(ratios.some(x=>x.visible<.1)) process.exitCode=1
