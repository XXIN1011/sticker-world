import { at, bolt, e, grain, motifText, p, paleWood, poly, r, repeat, shadow, teal, wood } from './grocery-illustration.mjs'
import { windowMerchandise } from './grocery-printed.mjs'

const enamel = '#315b52'
const edge = '#4f473b'
const trim = '#ddcb95'
const lampGold = '#f8dd9c'
const line = (d, color = edge, width = 1.4) => p(d, 'none', color, width)
const reflected = (d, opacity) => p(d, '#d6e9cf', 'none', 0, `opacity="${opacity}"`)
const screws = (x, y, dx, dy) => bolt(x,y) + bolt(x+dx,y) + bolt(x,y+dy) + bolt(x+dx,y+dy)

export function entranceBackdrop() {
  return shadow(360,1512,295,45)+
    poly([[88,1204],[119,1162],[134,1166],[129,1499],[101,1532],[88,1523]],'#987052',edge,2.5)+
    poly([[101,1208],[122,1181],[126,1486],[101,1524]],'#d3ae7d',edge,2.1)+
    poly([[96,1146],[137,1104],[602,1104],[626,1124],[615,1163],[96,1181]],'#bc8960',edge,2.4)+
    poly([[96,1146],[137,1104],[602,1104],[626,1124],[157,1126]],'#d3aa78',edge,2.2)+
    r(106,1134,505,51,'#c9a377','#6f5441',2,3)+
    r(122,1142,479,32,'#b18862','#e2c091',1.35,1)+
    repeat(6,j=>grain(133+j*73,1151,62))+
    r(601,1155,22,351,'#86745d',edge,2,3)+r(606,1165,10,329,'#b19872',edge,1,1)+
    r(113,1495,501,23,'#9d7858',edge,2,3)+
    line('M120 1500H608 M116 1513H607','#e4ba8b',1.2)+
    p('M194 1121v-15q0-10 14-10h12m265 25v-15q0-10 14-10h10','none',enamel,5.5)+
    p('M151 1513v9 H111 M627 1486v20h-27','none','#79664f',1.3)
}

function window(w, h) {
  const left=15,right=w-27,top=34,bottom=h-17
  const x=left+23,y=top+25,ww=right-left-44,hh=bottom-top-53
  const base = y+hh
  return shadow(w*.50,h-11,w*.48,14)+
    poly([[left,top],[left+26,top-27],[w-8,top-27],[right,top]],paleWood,edge,2.5)+
    poly([[right,top],[w-8,top-27],[w-8,bottom-24],[right,bottom]],'#9c6f50',edge,2.5)+
    r(left,top,right-left,bottom-top,'#cca46f',edge,2.8,1)+
    r(left+6,top+7,right-left-12,bottom-top-21,'#d6b384','#9e774f',1.4,1)+
    r(x-5,y-5,ww+10,hh+10,enamel,edge,2.2,2)+r(x,y,ww,hh,'#6b816d',edge,1.8,0)+
    r(x+4,y+6,ww-8,27,'#415950','none')+
    r(x+6,y+31,ww-12,hh-36,'#a58a69','none')+
    line(`M${x+6} ${y+51}h${ww-12}m${-ww+12} 24h${ww-12}`,'#d2b28a',1.7)+
    repeat(5,j=>line(`M${x+16+j*24} ${y+58}v${Math.max(hh-68,10)}`,'#65594a',1.1))+
    at(x+10,y+27,windowMerchandise(ww-20,Math.round(hh*.49)))+
    repeat(4,j=> {
      const tx=x+17+j*28, ty=base-5-j%2*8
      return p(`M${tx} ${ty}l-2-20q6-5 17 0l-2 20Z`,j%2?'#d2a069':'#ad694e',edge,1.1)+
        line(`M${tx+6} ${ty-18}q-13-14-9-22m9 22q12-20 17-21m-17 21-1-28`,'#5c7750',1.8)+
        e(tx-3,ty-35,5,2,'#87a36c','none')+e(tx+14,ty-37,5,2,'#b2be82','none')
    })+
    reflected(`M${x+2} ${y+55}l81 -49h15l-96 60Zm${ww-47} -49h17L${x+19} ${base-5}h-15Z`,.38)+
    line(`M${x+4} ${y+4}h${ww-8}m${5-ww} 0v${hh-10}`,'#eeefcc',1.35)+
    r(x+Math.round(ww*.49),y,6,hh,enamel,edge,1.3,0)+
    r(x,y+Math.round(hh*.47),ww,5,enamel,edge,1.2,0)+
    p(`M${left+3} ${base+12}h${right-left-5}v10H${left-2}v-5Z`,paleWood,edge,2)+
    r(left-3,bottom-17,right-left+6,17,wood,edge,2,1)+
    repeat(4,j=>grain(left+12+j*51,bottom-14,43))+
    screws(left+8,top+8,right-left-16,bottom-top-15)
}

function jamb(w,h) {
  const x=16,y=21,right=w-18,floor=h-4
  return p(`M2 ${floor}V${y-13}H${w-3}V${floor}H${right}V${y+6}H${x}V${floor}Z`,teal,edge,2.4)+
    p(`M${x} ${floor-1}V${y+6}H${right}V${floor-1}l-6-4V${y+13}H${x+6}V${floor-5}Z`,'#294940',edge,1.25)+
    line(`M7 ${floor-6}V${y-7}H${w-8}V${floor-5}`,'#98b395',1.6)+
    p(`M${x+6} ${y+13}h${right-x-12}l-9 9H${x+15}Z`,'#56715a',edge,1.2)+
    r(20,h-13,w-42,9,'#b68b58',edge,1.45,1)+
    repeat(2,j=>screws(5+j*(w-16),y+24,4,h-y-67))
}

function leafDoor(w,h,mirrored) {
  const hinge=16, free=w-(mirrored?44:36), top=22, fall=mirrored?29:22
  const bottom=h-34, foot=bottom+fall, kick=bottom-56, lite=top+14
  const panel = p(`M${hinge+9} ${lite}L${free-10} ${lite+fall-3}V${kick+fall-6}L${hinge+9} ${kick-3}Z`,
      '#b6d5b1',edge,1.45,'fill-opacity=".32"')+
    reflected(`M${hinge+11} ${lite+30}l${free-hinge-23} -12v9l${hinge-free+23} 14ZM${hinge+11} ${kick-40}l${free-hinge-23} -31v5l${hinge-free+23} 32Z`,.48)+
    line(`M${hinge+11} ${lite+2}L${free-12} ${lite+fall-1}m-${free-hinge-23} ${2-fall}v${kick-lite-9}`,'#e7e2b8',1.5)+
    p(`M${hinge+9} ${kick+8}L${free-10} ${kick+fall+6}v33L${hinge+9} ${bottom-13}Z`,enamel,edge,1.4)+
    line(`M${hinge+12} ${kick+12}l${free-hinge-25} ${fall-3}v27L${hinge+12} ${bottom-16}Z`,'#b8ad7f',1.1)+
    r(free-9,kick+fall-51,5,27,'#e4ca93',edge,1.5,2)+
    r(hinge-3,top+30,6,13,'#ac905c',edge,1.15,1)+r(hinge-3,bottom-34,6,13,'#ac905c',edge,1.15,1)+
    line(`M${hinge+3} ${top+4}l${free-hinge-6} ${fall-2}v${bottom-top-6}`,'#b7b789',1.3)
  // Punch the glass out of the wood-sized silhouette. The glazing tint remains a separate transparent fill.
  const opening = `M${hinge+9} ${lite}L${free-10} ${lite+fall-3}V${kick+fall-6}L${hinge+9} ${kick-3}Z`
  const silhouette = `M${hinge} ${top}L${free} ${top+fall}V${foot}L${hinge} ${bottom}Z`
  const cutout = p(silhouette+opening,teal,edge,2.1,'fill-rule="evenodd"')
  return (mirrored ? `<g transform="translate(${w} 0) scale(-1 1)">` : '') +
    cutout + panel + (mirrored?'</g>':'')
}

function canopy(w,h) {
  const sections=9, head=20, rail=h-34
  const stripBack=(j)=>28+j*(w-56)/sections, stripFront=(j)=>8+j*(w-16)/sections
  return p(`M29  ${head-8}h${w-58}l14 11H15Z`,'#97624d',edge,2)+
    repeat(sections,j=>{
      const l=stripBack(j), u=stripBack(j+1), a=stripFront(j), b=stripFront(j+1)
      const red=j%2===0
      const fabric=red?'url(#awning)':'#e2c69d'
      const hem=red?'#974e43':'#b58d63'
      return p(`M${l} ${head}H${u}Q${b+7} ${rail-13} ${b} ${rail}H${a}Q${a+7} ${rail-13} ${l} ${head}Z`,fabric,edge,1.6)+
        p(`M${a} ${rail}H${b}l-1 9Q${(a+b)/2} ${rail+24} ${a+2} ${rail+12}Z`,hem,edge,1.4)+
        line(`M${l+5} ${head+3}Q${a+10} ${rail-22} ${a+8} ${rail-3}m-3 7q${(b-a)*.4} 10 ${b-a-10} 0`,
          red?'#dd9172':'#f3dcac',1.45)+
        repeat(3,k=>line(`M${l+13+k*8} ${head+5}l${a-l+4} ${rail-head-9}`,red?'#aa5b4c':'#c6a980',.64))
    })+
    line(`M29 ${head}h${w-58}M13 ${rail+2}H${w-12}`,'#f1cd9b',1.7)
}

function lamp(w,h,small) {
  const x=small?4:13,y=small?4:9,wide=w-x*2,high=h-y*2-4
  const border=small?4:8
  return (small ? line(`M${w*.30} ${y+4}l6-8 8 8M${w*.67} ${y+4}l6-8 8 8`,'#82694a',1.5) :
    poly([[x+17,y],[x+30,y-6],[w-4,y-6],[w-4,y+high-8],[w-x,y+high],[w-x,y]],enamel,edge,2.4))+
    r(x,y,wide,high,small?'#6a7760':teal,edge,small?1.15:2.6,small?3:9)+
    r(x+border,y+border,wide-border*2,high-border*2,lampGold,'#8f6451',small?1:1.65,small?2:6)+
    r(x+border+3,y+border+3,wide-border*2-6,high-border*2-6,'none','#b38155',.9,small?1:3)+
    motifText(w/2,y+high*(small?.49:.50),small?9:28,small?'OPEN':'CORNER GOODS','#594336',
      small?'letter-spacing=".8"':'letter-spacing="2.3"')+
    motifText(w/2,y+high*(small?.74:.75),small?6.5:12,small?'08–19':'GROCERIES &amp; DRY GOODS','#85533d',
      small?'letter-spacing=".75"':'letter-spacing="1.5"')+
    (small ? '' : screws(x+6,y+7,wide-12,high-14))
}

function sill(w,h) {
  const near=h-15
  return shadow(w*.50,h-5,w*.49,7)+
    poly([[4,near-5],[38,12],[w-6,12],[w-32,near-5]],paleWood,edge,2.3)+
    poly([[4,near-5],[w-32,near-5],[w-6,12],[w-6,23],[w-30,near+7],[4,near+6]],'#5b775d',edge,2.5)+
    line(`M10 ${near-2}H${w-35}m-${w-52} -6 24-18h${w-90}`,'#ead3a3',1.8)+
    repeat(7,j=>line(`M${39+j*(w-70)/8} ${near-12}l20 -15`,'#a68059',1.35))+
    line(`M12 ${near+1}H${w-36}`,'#c9bd8d',1.1)
}

function doormat(w,h) {
  const corners=[[3,h-18],[35,12],[w-4,14],[w-27,h-12]]
  return shadow(w*.5,h-13,w*.49,12)+
    poly(corners,'#8b7353',edge,1.6)+
    p(`M8 ${h-22}L38 15l${w-46} 2-21 ${h-33}Z`,'#c7a678',edge,1.35)+
    p(`M12 ${h-22}L39 18l${w-50} 1-22 ${h-37}Z`,'url(#woven)','none')+
    line(`M18 ${h-25}l23 ${49-h}h${w-57}l-19 ${h-47}Z`,'#876345',1.5)+
    motifText(w/2,h*.64,Math.min(16,h*.23),'WELCOME','#5f4936','letter-spacing="1.6"')
}

export function architecture(kind,w,h,i) {
  switch(kind) {
    case 'facade': return window(w,h)
    case 'threshold': return sill(w,h)
    case 'entry': return jamb(w,h)
    case 'entry-door': return leafDoor(w,h,Boolean(i))
    case 'awning': return canopy(w,h)
    case 'lightbox': return lamp(w,h,Boolean(i))
    case 'mat': return doormat(w,h)
    default: return undefined
  }
}
