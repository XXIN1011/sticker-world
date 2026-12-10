import { g } from './grocery-illustration.mjs'

// Objects are projected around a contact point so racks, shelf levels and
// the goods resting on them move together. Free-standing goods keep aspect.
const planes = {
  candy: [[299,489],[232,274],1.34,1.62],
  grain: [[710,489],[752,274],1.28,1.62],
  cold: [[1164,485],[1218,274],1.32,1.59],
  daily: [[1530,512],[1549,312],1.30,1.59],
  island: [[840,936],[648,689],1.41,1.44],
  till: [[1480,1184],[1440,1102],1.48,1.36],
  wrap: [[1639,927],[1683,776],1.24,1.24],
  street: [[97,1494],[39,1527],1.28,1.45],
  bike: [[55,1535],[45,1527],1.44,1.23],
  stock: [[748,1318],[858,1167],1.43,1.49],
}

const shapes = new Set([
  'side-shop','threshold','store-entry','store-door-left','store-door-right','awning','store-sign','open-sign',
  'welcome-mat','street-bike','candy-shelf','grain-shelf','fridge-shell','fridge-door-left','fridge-door-right',
  'peg-wall','stationery-ledge','island-crate-0','island-crate-1','island-crate-2','offer-12','front-counter',
  'packing-table','bag-rack','cash-step','delivery-cart',
])
const packing = new Set(['packing-table','cash-step',...Array.from({length:9},(_,i)=>'cash-a-'+i),'cash-a-14'])
const bicycle = new Set(['street-bike','bike-lock','bike-parcel'])
const shelfTop = { 'candy-shelf':87, 'grain-shelf':72, 'fridge-shell':64 }

export function planeOf(piece) {
  if (piece.region==='counter') return packing.has(piece.id)?'wrap':'till'
  return bicycle.has(piece.id)?'bike':piece.region
}

export function onPlane(name,x,y) {
  const [[ox,oy],[nx,ny],sx,sy]=planes[name]
  return [nx+(x-ox)*sx,ny+(y-oy)*sy]
}

export function stagePiece(entry) {
  const {piece}=entry
  const plane=planeOf(piece)
  const [, , projectionX,projectionY]=planes[plane]
  const built=shapes.has(piece.id)||piece.id.startsWith('fridge-rail-')
  const sx=built?projectionX:Math.min(projectionX*1.10,projectionY)
  const sy=built?projectionY:sx
  const original=piece.target
  entry.layout={target:original,width:piece.width,height:piece.height,sx,sy,plane}
  if (built) piece.target=onPlane(plane,...original).map(Math.round)
  else {
    const [x,y]=onPlane(plane,original[0]+piece.width/2,original[1]+piece.height*.85)
    piece.target=[Math.round(x-piece.width*sx/2),Math.round(y-piece.height*sy*.85)]
  }
  piece.width=Math.ceil(piece.width*sx)
  piece.height=Math.ceil(piece.height*sy)
  piece.anchor=[Math.round(piece.anchor[0]*sx),Math.round(piece.anchor[1]*sy)]
  piece.snapLimit=Math.min(35,Math.round((piece.snapLimit??18)*sx))
  entry.art=g(entry.art,`scale(${sx} ${sy})`)
  const top = shelfTop[piece.id]
  if (top) {
    entry.layout.shelfTop=top
    piece.target[1]-=top
    piece.height+=top
    piece.anchor[1]+=top
    entry.art=g(entry.art,`translate(0 ${top})`)
  }
}
