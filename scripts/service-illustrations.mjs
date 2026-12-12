import { readFile, readdir } from 'node:fs/promises'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const folder = 'scripts/service-source/'

// Each generated sheet is a transparent sprite atlas. Find whole alpha
// islands before assigning cells so a hat or hand crossing a guide is kept.
function islands(rgba, w, h) {
  const owner = new Int32Array(w*h)
  const queue = new Int32Array(w*h)
  const shapes = []
  for (let i=0; i<w*h; i++) {
    if (owner[i] || rgba[i*4+3]<90) continue
    const id=shapes.length+1
    let n=1, x0=w, y0=h, x1=0, y1=0
    queue[0]=i
    owner[i]=id
    for (let q=0;q<n;q++) {
      const p=queue[q], x=p%w, y=p/w|0
      x0=Math.min(x0,x); x1=Math.max(x1,x)
      y0=Math.min(y0,y); y1=Math.max(y1,y)
      for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++){
        const t=p+w*j+k
        if (owner[t]!==0 || Math.abs(t%w-x)>1 || rgba[t*4+3]<90) continue
        queue[n++]=t
        owner[t]=id
      }
    }
    shapes.push({id,n,x0,x1,y0,y1})
  }
  return {owner,shapes}
}

export async function illustrations(only) {
  const result = new Map()
  for(const f of (await readdir(folder)).filter(f=>f.endsWith('.ids')).sort()){
    const name=f.slice(0,-4)
    if(only && !only.includes(name)) continue
    const ids=(await readFile(folder+f,'utf8')).trim().split(/\s+/).flatMap(group=>{
      const [area,seq]=group.split(':')
      return seq.split(',').map(n=>area+'-'+n)
    })
    const cols=Math.sqrt(ids.length)
    assert(Number.isInteger(cols),name)
    const {data,info}=await sharp(folder+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const {width:w,height:h}=info
    const {owner,shapes}=islands(data,w,h)
    const groups=ids.map(()=>[])
    const index=(x,y)=>Math.floor(x*cols/w)+cols*Math.floor(y*cols/h)
    for (const s of shapes) {
      if(s.n<35) continue
      const {x0,x1,y0,y1}=s
      const k=index((x0+x1)/2,(y0+y1)/2)
      groups[k].push(s)
    }
    const sizes=[]
    for (const [i,g] of groups.entries()){
      const id=ids[i]
      g.sort((a,b)=>b.n-a.n)
      if(!g.length||g[0].n<900) {
        console.warn('Missing sprite',name,id)
        continue
      }
      const keep=g.filter(s=>s.n>Math.max(55,g[0].n*.006))
      const l=Math.max(0,Math.min(...keep.map(s=>s.x0))-2)
      const t=Math.max(0,Math.min(...keep.map(s=>s.y0))-2)
      const r=Math.min(w,Math.max(...keep.map(s=>s.x1))+3)
      const b=Math.min(h,Math.max(...keep.map(s=>s.y1))+3)
      const idsInGroup=new Set(keep.map(s=>s.id))
      const width=r-l,height=b-t
      sizes.push(width+'x'+height)
      const out=Buffer.alloc(width*height*4)
      for(let y=t;y<b;y++) for(let x=l;x<r;x++) {
        const k=y*w+x
        if(!idsInGroup.has(owner[k])){
          if(owner[k] || data[k*4+3]<10 || ![-1,1,-w,w].some(d=>idsInGroup.has(owner[k+d])))continue
        }
        out.writeUInt32LE(data.readUInt32LE(k*4), ((y-t)*width+x-l)*4)
      }
      if(id.startsWith('skip-'))continue
      if ((id==='meeting-3'||id==='ladder-6') && name!=='details')continue
      assert(!result.has(id),id)
      result.set(id,{name,width,height,rgba:out})
    }
    console.log(name,sizes.join(' '))
  }
  return result
}
