import { at, bolt, e, g, grain, ink, metal, motifText, p, paleWood, poly, r, repeat, rotate, shadow, wood } from './grocery-illustration.mjs'
import { cast } from './grocery-scale.mjs'

const chalk='#ecdfb4'
const line=(d,color,width=1.35,opacity=1)=>p(d,'none',color,width,`opacity="${opacity}"`)

function wireBasket(w,h,x,y) {
  return at(x,y,
    e(w*.5,h*.43,w*.46,h*.32,'#847a59',ink,1.6)+
    e(w*.5,h*.39,w*.43,h*.29,'#c0ab7c',ink,1.3)+
    p(`M3 ${h*.38}Q${w*.50} ${h*.72} ${w-3} ${h*.38}L${w*.83} ${h*.81}Q${w*.49} ${h+1} ${w*.17} ${h*.81}Z`,
      '#827f67',ink,1.4)+
    repeat(8,j=>{
      const top=9+j*(w-16)/8,bottom=w*.18+j*w*.65/8, dip=h*.17*(1-Math.abs(j-3.5)/4)
      return line(`M${top} ${h*.44+dip}l${bottom-top} ${h*.29+dip}`,'#dbc6a1',.95)
    })+
    line(`M${w*.12} ${h*.63}q${w*.36} ${h*.25} ${w*.76} 0m${-w*.72} ${h*.10}q${w*.35} ${h*.22} ${w*.68} 0`,'#cbc098',1)+
    p(`M${w*.26} ${h*.58}q-3 ${-h*.55} ${w*.09} ${-h*.59}h${w*.30}q12 4 9 ${h*.57}`,'none','#525e50',2.6)+
    line(`M${w*.37} ${h*.08}h${w*.27}`,'#d29c73',3))
}

function basketBench() {
  return at(205,952,
    shadow(99,100,115,27)+
    poly([[5,37],[30,13],[204,13],[188,44],[6,45]],paleWood,ink,2.2)+
    poly([[6,45],[188,44],[204,13],[204,24],[188,55],[6,56]],wood,ink,2.3)+
    p('M13 51h12v58l-12 4Zm157-1h11v61l-11 5Zm26-29 8-8v68l-8 6Z','#997253',ink,2)+
    p('M25 82h146v10H25Z',wood,ink,1.8)+grain(31,84,136)+
    line('M11 47h174m-155-29h167','#e1c39b',1.5)+grain(26,37,156)+bolt(22,51)+bolt(174,51)+
    wireBasket(56,39,26,1)+wireBasket(58,43,113,-1)+wireBasket(59,43,113,-8)+
    rotate(8,97,61,r(79,47,35,25,'#e9c998','#8a644e',1.2,2)+motifText(97,64,9,'TAKE','#644d3c')))
}

function notices() {
  return at(180,795,r(0,0,74,98,'#846952',ink,1.75,2)+r(4,4,66,90,'#bba179','#e2be89',1.4,2)+
    rotate(-7,37,33,r(11,12,49,46,'#efe1b7','#9a755a',1.35,2)+motifText(34,27,9,'WEEKEND','#6f533d')+
      line('M21 33h28m-30 6h24m-19 7h20','#a58062',1.05)+bolt(33,14))+
    rotate(4,43,67,r(20,54,44,28,'#a7b09a','#6d7762',1,2)+motifText(42,71,8,'FRESH','#4e6051')+bolt(39,56)))
}

function streetIron(x,y) {
  return at(x,y,r(0,0,120,36,'#827b67','#635c50',2.2,3)+
    r(5,4,110,27,'#9d9478','#c4b89a',1.5,2)+
    repeat(12,j=>p(`M${11+8*j} 8l-4 18h4l4-18Z`,'#5d5d52','#777463',.85))+bolt(5,5)+bolt(114,28))
}

function pavementMarks() {
  return at(1753,1603,rotate(-4,68,37,streetIron(0,0)))+
    line('M1190 1691l88-3m192 41 92-4m404-97 57-15','#ece0bf',1.5,.66)+
    repeat(28,j=>{
      const x=20+(j*137)%2110,y=1575+(j*47)%152
      return line(`M${x} ${y}q8 2 13 1m-4 3h11`,'#817667',.85,.38)
    })
}

function checkoutMat() {
  const d='M1521 1216H1638l-20 63h-128Z'
  return p(d,'#756f58','#82735c',1.2)+p(d,'url(#woven)','none')+
    line('M1527 1221h102l-18 52h-112Z','#b5a77e',1.2,.82)
}

function scuffs() {
  return repeat(87,i=>{
    const x=190+i*347%1790,y=802+i*173%738
    const length=5+i*11%26
    return g(line(`M${x} ${y}q${length*.37} ${i%3-1} ${length} ${i%4-1}`,i%3===0?'#fff0ca':'#8d735e',.7+i%3*.38), '', .30)
  })
}

export function storeDetails() {
  return pavementMarks()+scuffs()+notices()+basketBench()+checkoutMat()+
    cast.map(({x,y,height})=>shadow(x+10,y-2,height*.23,height*.055)+shadow(x-8,y-1,height*.15,height*.048)).join('')+
    at(1830,1518,r(0,0,85,34,metal,'#80755f',1.55,3)+r(6,6,73,21,'#a29877','#d6ccaa',1,2)+
      repeat(6,j=>line(`M${16+j*9} 10v13`,'#756c5a',1.95))+bolt(5,4)+bolt(80,28))+
    line('M126 1509l28-4m762 63 43-2m-21-7 19-1',chalk,1.7,.63)
}
