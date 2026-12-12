import assert from 'node:assert/strict'
import {shelves} from './atlas.mjs'
import {id,positive,label} from './schema.mjs'

// Two passes compute distance to transparency or the edge (Manhattan metric).
export function grip(alpha,w,h,density) {
  const d=new Uint16Array(w*h)
  for(let i=0;i<d.length;i++) if(alpha[i]>=96)
    d[i]=1+Math.min(i%w?d[i-1]:0,i>=w?d[i-w]:0)
  let best=-1
  for(let i=d.length-1;i>=0;i--) if(d[i]){
    d[i]=Math.min(d[i],1+(i%w===w-1?0:d[i+1]),1+(i+w>=d.length?0:d[i+w]))
    if(best<0||d[i]>d[best])best=i
  }
  assert(best>=0,'空贴纸或无实体取件点，请增加不透明区域')
  return [(best%w+.5)/density,(Math.floor(best/w)+.5)/density]
}
export function paginate(input,pieces) {
  const pages=(input.pages??[]).map(({id:key,label:name=key,width=400,height=280,regionId,paper})=>{
    assert(positive(width)&&positive(height)&&width<=8192&&height<=8192,'纸页尺寸 '+key)
    return {id:id(key),label:label(name),width,height,region:regionId,paper}
  })
  const assigned=pages.map(()=>[])
  function assign(p,i,sheet){
    p.page=i
    p.sheet=sheet
    p.region??=pages[i].region
    assigned[i].push(p)
  }
  function pageIndex(a){
    const index=pages.findIndex(page=>page.id===a.pageId)
    assert(index>=0,a.id+' 未知 pageId '+a.pageId)
    return index
  }
  for(const [i,a] of input.pieces.entries()){
    if(a.sheet===undefined)continue
    assert(Array.isArray(a.sheet)&&a.sheet.length===3&&a.sheet.every(Number.isFinite)&&a.sheet[2]>0,a.id+' 检查 sheet')
    assign(pieces[i],pageIndex(a),a.sheet)
  }
  for(const [i,a] of input.pieces.entries()){
    if(a.sheet!==undefined)continue
    const p=pieces[i]
    const scale=a.displayScale??Math.min(4,Math.max(0.25,88/Math.max(p.width,p.height)))
    const w=p.width*scale,h=p.height*scale
    assert(Number.isFinite(scale)&&scale>0&&Math.max(w,h)>=24,a.id+' 请增大 displayScale')
    const fixed=a.pageId!==undefined
    for(let j=fixed?pageIndex(a):0;;j++){
      const added=j===pages.length
      if(added){
        const key='auto-'+(j+1)
        assert(!pages.some(page=>page.id===key),'请避开保留页名 '+key)
        pages.push({id:key,label:'贴纸 '+(j+1),width:400,height:280})
        assigned.push([])
      }
      const page=pages[j],items=assigned[j]
      const boxes=items.map(({width,height,sheet:[x,y,s]})=>[x-width*s/2,y-height*s/2,x+width*s/2,y+height*s/2])
      let found
      if(shelves([...items,p]) && (!page.region||!p.region||page.region===p.region)){
        const xs=[10,...boxes.map(b=>b[2]+10)].sort((a,b)=>a-b)
        const ys=[10,...boxes.map(b=>b[3]+10)].sort((a,b)=>a-b)
        outer:for(const y of ys)for(const x of xs){
          if(x+w<=page.width-10 && y+h<=page.height-10 &&
            boxes.every(([l,t,r,b])=>x>=r+9.999||y>=b+9.999||x+w+9.999<=l||y+h+9.999<=t)){
            found=[x+w/2,y+h/2,scale]
            break outer
          }
        }
      }
      if(found){assign(p,j,found);break}
      assert(!fixed&&!added,page.id+' 无法容纳 '+p.id+'，请换页或检查区域、展示尺寸和图集上限')
    }
  }
  return pages
}
