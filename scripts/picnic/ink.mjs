import sharp from 'sharp'

// Only the new, digitally illustrated masters are used. Segment the white page
// by connectivity, keeping paper-white details enclosed by the linework.
export async function separate(page, holes = []) {
  const { data, info: {width:w, height:h} } = await sharp(`scripts/picnic/page${page}.png`).removeAlpha().raw().toBuffer({ resolveWithObject:true })
  const n = w*h, ids = new Int32Array(n), queue = new Int32Array(n)
  function value(i) { return Math.min(data[3*i],data[3*i+1],data[3*i+2]) }
  function flood(start, id, paper) {
    let a = 0, b = 0
    function visit(i) {
      if (ids[i] || (paper && value(i) < 170)) return
      ids[i] = id
      queue[b++] = i
    }
    visit(start)
    while (a < b) {
      const i = queue[a++]
      if (i%w) visit(i-1)
      if (i%w<w-1) visit(i+1)
      if (i>=w) visit(i-w)
      if (i<n-w) visit(i+w)
    }
    return queue.slice(0,b)
  }
  flood(0,-1,true)
  for (const [x,y] of holes) flood(y*w+x,-1,true)
  const parts = [null]
  for (let i=0;i<n;i++) {
    if(ids[i]) continue
    const pixels = flood(i,parts.length,false)
    if(pixels.length<25) continue
    let l=w,r=0,t=h,b=0
    for (const p of pixels) {
      const x = p%w, y = Math.floor(p/w)
      l=Math.min(x,l); r=Math.max(x,r); t=Math.min(y,t); b=Math.max(y,b)
    }
    parts.push({l,t,r,b,pixels})
  }
  // The spray touches the paint tube at its nozzle on the third master.
  if (page===3) {
    const spray=parts[26]
    const tube=spray.pixels.filter(i=>i%w>=511)
    spray.pixels=spray.pixels.filter(i=>i%w<511)
    spray.r=510
    parts.push({l:511,r:580,t:193,b:236,pixels:tube})
  }
  function tile(indices) {
    const group = indices.map(i=>parts[i])
    const l=Math.min(...group.map(c=>c.l))-1, t=Math.min(...group.map(c=>c.t))-1
    const width=Math.max(...group.map(c=>c.r))-l+2, height=Math.max(...group.map(c=>c.b))-t+2
    const raw={width,height,channels:4}, rgba=Buffer.alloc(width*height*4)
    for (const {pixels} of group) for(const p of pixels) {
      const put = (i,edge) => {
        const j = ((Math.floor(i/w)-t)*width+i%w-l)*4
        if(!edge) data.copy(rgba,j,i*3,i*3+3)
        rgba[j+3] = edge ? 255-value(i) : 255
      }
      let rim = false
      for(const q of [p-1,p+1,p-w,p+w]) if(ids[q]===-1) {
        rim=true
        if (value(q)<235) put(q,true)
      }
      put(p,rim && value(p)>28)
    }
    return {rgba,raw,l,t,width,height}
  }
  return {parts, tile, w,h}
}

if (process.argv[2]==='index') for (let page=1;page<=3;page++) {
  const {parts,w,h} = await separate(page)
  const labels=parts.slice(1).map(({l,r,t,b},i)=>`<text x="${(l+r)/2}" y="${(t+b)/2+6}">${i+1}</text>`).join('')
  const input=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g font-family="Arial" font-weight="bold" font-size="18" fill="#0030ff" stroke="white" stroke-width="3" paint-order="stroke" text-anchor="middle">${labels}</g></svg>`)
  await sharp(`scripts/picnic/page${page}.png`).composite([{input}]).toFile(`art-check/picnic/index${page}.png`)
  console.log(page,parts.length-1)
}
