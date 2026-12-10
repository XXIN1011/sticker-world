import {
  at, bolt, boxPaper, e, fitArt, g, goods, grain, ink, metal, milk, motifText, p, paleWood,
  poly, price, r, receipt, repeat, rotate, scaled, shadow, sprig, teal, tone, wood,
} from './grocery-illustration.mjs'
import { architecture, entranceBackdrop } from './grocery-storefront.mjs'
import { storeDetails } from './grocery-dressing.mjs'
import { fixtures } from './grocery-scale.mjs'

const text = (x,y,s,words,fill=ink) => motifText(x,y,s,words,fill,'letter-spacing="2.2"')
export const corner = (x,y,flip=1) =>
  p(`M${x} ${y-9}v9h${flip*14}`,'none','#765f50',1.65,'opacity=".56" stroke-dasharray="4 2"')
function terrazzo() {
  // The corner at the foot of a tile is the same projected point on the next row.
  const project = (column, y) => [258-(y-687)*.182+column*(56+(y-687)*.0195),y]
  const course = i => 685+43*i+1.51*i*i
  const colors=['#dec19a','#e6c6a0','#ecd0a6','#d9b899','#e7cba7','#e4c49a','#ead0aa']
  return repeat(15,i=>repeat(35,j=>{
    const col=j-2, y=course(i), bottom=course(i+1)
    const corners=[project(col,y),project(col+1,y),project(col+1,bottom),project(col,bottom)]
    const [x]=corners[0], palette=colors[(i*19+j*7+j%5)%colors.length]
    return poly(corners,palette,'#ad8c6b',1.45)+
      p(`M${x+1} ${y+2}h${corners[1][0]-x-3}M${x+2} ${y+4}L${corners[3][0]+2} ${bottom-2}`,
        'none','#f4dfb5',1.1,'opacity=".60"')+
      repeat(9,k=>{
        const gy=y+4+(k*73+j*11)%(bottom-y-8), [gx]=project(col+.09+(k*13%65)*.01,gy)
        return e(gx,gy,.8+(k%4)*.48,.52+k%3*.28,k%3===0?'#a48166':'#f6deae','none',0,'opacity=".62"')
      })
  }))
}
const wallCards = () =>
  repeat(3,i=>at(1602+i*103,347,g(rotate(i*7-7,43,53,
    r(1,3,94,112,'#b6a082','none')+r(0,0,90,108,i===0?'#eed5a0':i===1?'#bbc5a0':'#e5aa87','#ab8060',1.8,2)+
    r(8,9,74,90,'none','#765847',1.2,1)+sprig(45,38,tone(i+1)[2],i)+text(45,62,12,['NOTE','POST','WRAP'][i])+
    p('M22 74h46m-40 7h34m-35 7h35','none','#765847',1.4)),'scale(.77)')))+
  at(351,332,g(r(0,0,155,94,'#bc8062','#8b5b4a',4,7)+r(9,9,137,76,'#e9be8d','#f4d3a3',2,4)+
    e(77,42,22,22,'#954c43','none')+sprig(77,42,'#f5d79c',1)+text(77,77,11,'EST. 1986'),'scale(.72)'))+
  at(935,250,shadow(170,89,185,31)+r(0,4,346,95,'#743f37','#684135',2,6)+r(10,12,326,75,'#d49c6c','#f0c598',2,3)+
    text(173,47,32,'CORNER GOODS','#584034')+text(173,71,11,'WEEKEND DELIVERY','#754939')+bolt(19,23)+bolt(327,23))+
  at(1780,272,e(33,34,26,28,teal,ink,2.6)+e(33,32,21,22,'#f0dbb0',ink,1.8)+
    repeat(12,i=>rotate(i*30,33,32,p('M33 13v4','none',ink,1.4)))+p('M32 32l-5-10m5 10 12-2','none','#873e38',2)+e(33,32,2,2,ink,'none'))

export function board() {
  const floor='M258 690H1939L2117 1505 1857 1601 97 1570Z'
  const side='M258 315L102 448 102 1515 258 690Z'
  const right='M1939 315L2076 414 2117 1505 1939 690Z'
  const pavement='M5 1501L93 1474 2124 1497 2157 1584 2157 1800 0 1800Z'
  return r(0,0,2160,1800,'url(#air)','none',0)+
    r(43,40,2074,1702,'#c9a984','#ad8f70',2,38)+r(52,48,2056,1678,'#d8b992','#efd2a3',2,35)+
    shadow(1060,1502,1060,186)+
    p(pavement,'url(#street)','#8f8b7a',3)+
    `<clipPath id="walk"><path d="${pavement}"/></clipPath><g clip-path="url(#walk)">${repeat(6,i=>repeat(17,j=>{
      const x=j*155-i*26-119, y=1507+i*54
      return poly([[x,y],[x+154,y],[x+124,y+54],[x-30,y+54]],['#bcb7a5','#c0b9a8','#d0c2aa','#aeb0a0','#c5bfad'][(i*2+j*3+j%4)%5],'#8f9587',1.6)+
        p(`M${x+5} ${y+4}h145l-25 45`,'none','#e2d6ba',1.25)
    }))}${p('M0 1727q1000 12 2160-8v80H0Z','#9da39a','#82867a',3)+p('M0 1741q800 12 2160-10','none','#d2ccb2',3,'stroke-dasharray="37 3"')}</g>`+
    p(floor,'url(#floor)',ink,3)+`<clipPath id="floor"><path d="${floor}"/></clipPath><g clip-path="url(#floor)">
      ${terrazzo()}${p('M2160 1260L1600 725 1467 725 2080 1448Z','#928b79','none',0,'opacity=".16"')}
      ${e(730,1140,645,415,'url(#sky-pool)','none')}
      ${e(1640,1437,515,314,'url(#room-pool)','none')}
      ${p('M124 1515L758 920 1006 920 403 1546Z','#fff2c9','none',0,'opacity=".27"')}
      ${p('M590 1568L1095 1024 1156 1053 730 1574Z','#fff5d1','none',0,'opacity=".31"')}
      ${p('M629 1490L1840 1493l19 18-25 16H583Z','#b49473','none',0,'opacity=".66"')}
    </g>`+
    p(side,'url(#left-wall)',ink,3)+p(right,'url(#left-wall)',ink,3)+
    p('M258 315H1939V690H258Z','url(#plaster)',ink,3)+
    p('M257 291H1940l120 105-12 25-117-91H264L105 455l-22-9Z',paleWood,'#85634f',2.8)+
    p('M258 315H1938v15H258L102 455v-13Z','#9e765b','#86674e',2)+
    p('M259 335H1936M259 342H1936','none','#f8e3b8',2.5)+
    repeat(15,i=>p(`M${264+i*115} 343v309`,'none','#ac886e',1.15,'opacity=".28"'))+
    e(615,356,439,137,'url(#sky-pool)','none')+
    p('M256 626H1941l124 640v94l-126-668H258L103 1516v-118Z','#ad785c','#805444',2.2)+
    p('M261 633H1937m-1678 41h1678M109 1394l147-764m1686-1 124 639','none','#dcb791',3.2)+
    repeat(18,i=>p(`M${270+i*93} 643v36`,'none','#916149',1.8))+
    p('M129 1518l37 4 75-347-33-4Z','#866353',ink,2)+
    p('M1939 690l181 812-14 28-184-838Z','#8f6c53',ink,2)+
    p('M96 1570l1760 30 261-95v19l-260 97-1765-33Z','#9b765a','#896b55',2)+
    p('M106 1568l1747 27 259-93','none','#f7dcb4',3)+
    wallCards()+
    p('M410 354q650 18 1050 0','none','#9e7958',2)+
    repeat(4,i=>at(484+i*272,339,p('M0 0v25l-16 12h34L2 25V0Z',metal,'#785847',1.8)+e(1,37,14,5,'#ffe8ad','#aa845b',1)))+
    g(p('M139 767l96-143-3-129-95 128Z','#5a6f62','#866447',3)+
      p('M148 747l76-116-3-116-73 102Z','#c7d0a8','#ead5a2',3)+
      p('M147 649l77-108m-77 150 75-111m-37 110 2-123','none','#777d5d',3)+
      p('M145 724l76-116M146 676l74-118','none','#fff3d0',2.2),'',.83)+
    ['candy','grain','cold','daily','island','till','wrap'].map(key=>{
      const {x,width,floor}=fixtures[key]
      return shadow(x+width*.5,floor-4,width*.53,25)
    }).join('')+shadow(1028,1503,282,53)+shadow(404,1524,268,35)+
    p('M111 1685l51 2m1608 18 133-3m-53-22 57 1','none','#eee0be',2.3)+
    repeat(120,i=>{
      const x=17+(i*193)%2106,y=146+(i*197)%1550
      return p(`M${x} ${y}l${(i%4)+2} ${i%3-1}`,'none',i%2?'#f7e4bc':'#7a6558',.8,'opacity=".35"')
    })+
    storeDetails()+entranceBackdrop()+
    [...['candy','grain','cold','daily','island','till'].flatMap(key=>{
      const {x,width,floor}=fixtures[key]
      return [[x+14,floor-11],[x+width-28,floor-11]]
    }),[770,1501],[988,1405],[1251,1592],[250,1513],[595,1513]]
      .map(([x,y],i)=>corner(x,y,i%2?-1:1)).join('')
}

export function shelf(w,h,rows,kind='candy') {
  const candy=kind==='candy'
  const fill=candy?wood:paleWood
  const backing=candy?'#905d4d':'#9b9367'
  const reserve=candy?[
    ['tin','tin','carton','round'],['tin','round','tin','jar'],['hang-bag','packet','hang-bag','carton'],['carton','tin','round','bag'],
  ]:[
    ['paper-fold','paper-fold','carton'],['beans','beans','jar'],['beans','jar','paper-fold'],['sack','sack','oil-tin'],
  ]
  return shadow(w*.5,h-11,w*.53,16)+
    poly([[9,12],[w-29,12],[w-8,3],[w-8,h-29],[w-29,h-9],[9,h-10]],fill,ink,2.5)+
    r(11,14,w-40,h-36,backing,ink,1.6)+
    repeat(13,i=>p(`M${19+i*(w-51)/13} 19v${h-45}`,'none','#674e3f',1.15,'opacity=".33"'))+
    r(14,15,w-47,h-39,'url(#rib)','none',0)+
    rows.map((y,j)=>{
      const count=candy?[10,9,7,8][j]:[8,7,7,5][j]
      const shelfDepth=candy&&j===2?18:10
      const backFacing=repeat(count,k=>{
        const size=(candy?22:j===3?38:26)+(k*13+j*3)%7
        const x=28+k*(w-78)/count+(j*13+k*4)%6
        const tall=(candy?30:j===3?45:34)+(k*7+j*5)%8
        return at(x,y-tall-shelfDepth,goods(reserve[j][k%reserve[j].length],size,tall,(j*3+k*5)%8))
      })
      const hanging=candy&&j===2?p(`M22 ${y-47}h${w-56}`,'none','#d3ac74',2)+
        repeat(count,k=>bolt(38+k*(w-79)/count,y-47)):''
      return hanging+g(backFacing,'',.24)+rail(w,y,kind)
    }).join('')+
    poly([[2,13],[24,3],[w-7,3],[w-26,17],[2,17]],paleWood,ink,2)+
    (candy?p(`M18 18h${w-55}l-3 9q-17 8-37 0-22 8-44 0-22 8-44 0-22 8-44 0-22 8-44 0-23 8-47 0l-26-2Z`,'#a76c52','#654333',1.5)+
      p(`M22 21h${w-62}`,'none','#dfb67d',1.2):
      p(`M15 ${h-19}h${w-48}v10H15Z`,'#8d7751','#63543f',1.7)+repeat(10,i=>p(`M${24+i*(w-68)/10} ${h-15}h7`,'none','#bda375',1.1)))+
    r(5,15,11,h-22,fill,ink,2)+r(w-34,15,11,h-21,fill,ink,2)+
    p(`M${w-22} 19l13-9v${h-39}l-13 15Z`,fill,ink,2)+
    p(`M8 22v${h-42}m${w-36} ${-h+42}v${h-42}`,'none','#f5d4a0',1.5)+
    repeat(4,i=>bolt(10,29+i*(h-55)/3)+bolt(w-28,29+i*(h-55)/3))
}
export function rail(w,y,kind='candy') {
  const isCold=kind==='cold', top=isCold?metal:paleWood, face=isCold?'#779196':kind==='grain'?'#a67451':'#985a42'
  return poly([[11,y-6],[26,y-18],[w-13,y-18],[w-27,y-6]],top,ink,1.5)+
    p(`M11 ${y-6}h${w-38}v8H11Z`,face,ink,1.4)+
    p(`M17 ${y-2}h${w-52}`,'none',isCold?'#e5e8cc':'#f0c68c',1.1)+
    repeat(7,i=>p(`M${32+i*(w-72)/7} ${y-12}v4h6`,'none','#765f50',1,'opacity=".53"'))
}
export function freezer(w,h) {
  return shadow(w*.51,h-14,w*.51,19)+
    poly([[6,24],[26,6],[w-6,6],[w-6,h-23],[w-27,h-7],[6,h-7]],teal,ink,3)+
    poly([[14,26],[32,11],[w-14,11],[w-31,26]],metal,ink,2.2)+
    r(10,23,w-39,h-36,'#4a716f',ink,2.4,10)+r(24,59,w-62,h-86,'url(#chill)','#334d54',2.3,6)+
    p(`M28 63v${h-97}m${w-70} ${-h+97}v${h-97}`,'none','#d9edcc',3.5,'opacity=".65"')+
    g(repeat(8,i=>p(`M${45+i*(w-88)/8} 70v${h-108}`,'none','#c0d4cb',1.1)),'',.38)+
    r(26,30,w-66,24,'#e4d9ad',ink,1.5,4)+r(35,34,w-86,16,'#b7c3a2','#82957e',1,3)+
    text(w/2,46,Math.min(12,(w-88)*.068),'ARCTIC / COLD DRINKS','#375b59')+
    repeat(14,i=>p(`M${29+i*(w-70)/14} ${h-33}v10`,'none','#314e4e',2.2))+
    r(w-70,h-31,24,7,'#eab16d','#6c5744',1.1,1)+bolt(19,40)+bolt(w-39,40)+bolt(16,h-19)
}
export function glassDoor(w,h,right=false) {
  const knob=right?15:w-16
  return r(5,6,w-10,h-13,'url(#glass)','none',0,6,'opacity=".105"')+
    r(5,6,w-10,h-13,'none','#4c716d',7,6)+
    r(8,9,w-16,h-19,'none','#bdd4c0',2,4)+
    p(`M18 ${h*.5}L${w-20} 40v11L17 ${h*.55}Zm20 ${h*.12}L${w-23} ${h*.28}v5L38 ${h*.64+6}Z`,'#f4ffdc','none',0,'opacity=".17"')+
    p(`M15 19h${w-33}m${-w+33} 0v66`,'none','#f1f9de',2.7,'opacity=".79"')+
    r(knob-4,h*.46,7,43,metal,'#4a6965',1.6,3)+bolt(knob,h*.46+4)+bolt(knob,h*.46+38)+
    r(right?w-13:7,32,6,18,teal,ink,1,1)+r(right?w-13:7,h-53,6,18,teal,ink,1,1)
}
export function standingBoard(w,h) {
  const stock=repeat(3,col=>{
    const begin=43+col*101
    return r(begin-5,34,83,14,['#b27154','#688177','#a08b60'][col],ink,1.0,2)+
      text(begin+36,44,8,['WRITING','POST','WRAP'][col],'#f5e2bb')+
      repeat(4,j=>{
        const x=begin+j*23,y=88+(j%2)*26+(col%2)*7
        return p(`M${x+10} ${y-4}v7`,'none','#785c46',1.3)+
          g(at(x,y,goods(['pencils','envelope','tape','twine'][(j+col)%4],18+(j%2)*5,25+(j%3)*7,(col*3+j)%8)), '', .85)
      })+
      repeat(3,j=>at(begin+10+j*20,h-87,goods(j%2?'packet':'book',22,18+(j%3)*4,(j+col+2)%8)))
  })
  return shadow(w*.51,h-10,w*.52,14)+poly([[3,12],[w-22,4],[w-3,14],[w-3,h-22],[w-23,h-10],[3,h-7]],wood,ink,2.6)+
    r(13,25,w-43,h-51,'#d2b384','#81624e',2,4)+
    r(17,28,w-51,h-57,'url(#dots)','none',0)+
    p(`M6 14h${w-28}v${h-26}M8 22v${h-43}`,'none','#f1cc9a',2.4)+
    stock+r(12,h-45,w-42,20,paleWood,ink,2)+grain(22,h-41,w-65)+
    repeat(4,i=>bolt(8,32+i*(h-65)/3)+bolt(w-26,32+i*(h-65)/3))
}
export function plinth(w,h,i) {
  const [a,b,c]=tone(i)
  return shadow(w*.51,h-11,w*.52,15)+
    poly([[4,42],[42,6],[w-4,6],[w-4,h-39],[w-42,h-8],[6,h-8]],boxPaper,c,2.7)+
    poly([[6,43],[45,11],[w-8,11],[w-44,43]],paleWood,c,2.3)+
    poly([[w-44,43],[w-8,11],[w-8,h-39],[w-44,h-8]],b,c,2.2)+
    r(7,43,w-50,h-50,a,c,2.5)+r(14,49,w-64,h-63,'url(#rib)','none',0)+
    repeat(3,k=>grain(17,54+k*(h-59)/3,w-73))+
    p(`M8 44h${w-50}m-${w-50} 6v${h-63}`,'none','#f5d7a6',2.4)+
    repeat(2,k=>bolt(14+k*(w-67),54)+bolt(14+k*(w-67),h-20))
}
export function stool() {
  return shadow(39,51,37,7)+
    p('M8 22v28h6V19m43 0v34h7V19m2 0 3-6v31l-5 6Z',wood,ink,1.6)+
    poly([[5,20],[17,8],[71,8],[61,20]],paleWood,ink,1.75)+
    poly([[5,20],[61,20],[71,8],[71,14],[62,27],[5,27]],wood,ink,1.6)+
    grain(16,13,40)+bolt(56,24)+bolt(11,23)
}
export function openBox(w,h,i=4) {
  const [a,b,c]=tone(i)
  return shadow(w*.49,h-6,w*.51,10)+
    poly([[6,37],[28,14],[w-19,11],[w-6,35],[w-9,h-20],[w-31,h-6],[10,h-10]],boxPaper,c,2.2)+
    poly([[7,38],[30,20],[w-20,18],[w-9,36],[w-27,52],[16,50]],'#73604b',c,2.2)+
    poly([[28,28],[w-21,25],[w-15,35],[w-32,47],[22,45]],'#957654',c,1.1)+
    poly([[8,37],[3,19],[21,3],[29,19]],a,c)+
    poly([[w-21,19],[w-15,4],[w-3,22],[w-6,35]],a,c)+
    poly([[8,40],[w-30,50],[w-31,h-6],[10,h-10]],boxPaper,c,2)+
    p(`M12 44l${w-44} 9m${-w+47} 14 9 1m-7 4 15 2`,'none','#f6d9a5',1.75)+
    p(`M${w-31} 54l20-14v${h-61}l-20 13Z`,b,c,1)+
    text((w-18)/2,h-17,Math.min(12,(w-38)/9),i%2?'BRITTLE':'ROOM TEMP',c)
}
export function flap(w,h,i) {
  const [a,,c]=tone(i)
  return poly([[3,h-15],[w*.22,7],[w-12,4],[w-4,h-21],[w*.78,h-4]],boxPaper,c,2.5)+
    poly([[5,h-16],[w*.23,8],[w-15,6],[w-23,14],[w*.27,16],[15,h-12]],a,c)+
    p(`M18 ${h-16}l${w*.13} ${19-h}h${w*.51}m-${w*.41} 6  -9 ${h-29}`,'none','#8c674a',1.3)+
    p(`M${w*.64} 7l-8 ${h-18} 12 3 10 ${12-h}Z`,'#dfc49b','#ae8b63',1.2)+
    p(`M22 ${h-18}q${w*.3} 1 ${w*.52} 7`,'none','#f4d2a0',2)
}
export function crate(w,h,i) {
  return plinth(w,h,i)+
    poly([[12,40],[46,14],[w-12,14],[w-47,40]],'#715c43',ink,2)+
    p(`M49 19h${w-76}m-${w*.5} 6h${w*.38}`,'none','#b18c5d',2)+
    p(`M8 50h${w-52}m-${w-55} ${h*.19}h${w-54}m-${w-54} ${Math.max(10,h*.2-3)}h${w-54}`,'none','#6d503f',2.4)+
    r(7,44,11,h-52,paleWood,ink,1.6)+r(w-53,44,11,h-52,paleWood,ink,1.6)+bolt(12,h-15)+bolt(w-47,h-15)
}
export function deliveryCart(w,h) {
  return scaled(0,0,w,h,shadow(48,94,45,6)+e(31,86,11,11,'#4b5854',ink,1.6)+e(80,79,10,10,'#404c4b',ink,1.6)+
    e(31,86,8.5,9,'none','#717673',.8)+e(80,79,7.5,8,'none','#6c7470',.8)+
    e(31,86,6,6,metal,ink,1.2)+e(80,79,5,5,metal,ink,1.2)+
    e(31,86,2.5,2.5,'#786650',ink,.8)+e(80,79,2,2,'#786650',ink,.8)+
    p('M25 81q-2 6 1 11m48-14q0 4 3 6','none','#b1ad89',.75)+
    p('M34 79 22 17Q19 6 8 10L3 14l4 3 7-4 3 4 11 64 8 5 48-8 9-10-5-4Z',teal,ink,2)+
    poly([[34,73],[53,61],[92,65],[83,77],[39,82]],metal,ink,1.9)+
    p('M18 17 29 78q.5 3 7 5l45-8m-31-11 37 3-6 8','none','#c2c2a2',.8)+
    repeat(7,j=>p(`M${45+j*5} ${76-j*.65}l6-9`,'none','#5d7770',.55,'opacity=".74"'))+
    p('M38 31l7 38m16-43 6 36M27 21l34 5v7l-32-6m3 18 34 5 1 7-34-5 4 17','none','#577775',2.6)+
    p('M9 10l9-2 4 7','none','#a76f50',5)+bolt(38,73)+bolt(83,71))
}
export function counter(w,h) {
  return shadow(w*.55,h-10,w*.53,20)+
    poly([[8,53],[60,8],[w-12,8],[w-11,h-45],[w-56,h-9],[10,h-9]],teal,ink,3)+
    poly([[8,53],[60,8],[w-12,8],[w-56,53]],paleWood,ink,2.5)+
    poly([[w-56,53],[w-12,8],[w-11,h-45],[w-56,h-9]],'#3d6e66',ink,2.5)+
    r(11,53,w-68,h-62,'url(#teal)',ink,2.4,3)+
    repeat(Math.floor(w/25),i=>p(`M${21+i*22} 65v${h-81}`,'none','#406d62',1.3,'opacity=".64"'))+
    p(`M16 57h${w-78}m-${w-79} 5h${w-77}m-${w-74} ${h-76}h${w-77}`,'none','#c9c7a5',2.1)+
    r(w*.31,h*.53,w*.34,h*.28,'#d9b683','#6f5242',2,5)+sprig(w*.48,h*.655,'#94634b',2)+
    p(`M26 51l40-35h${w-104}`,'none','#f9e1b8',2)+bolt(20,h-19)+bolt(w-68,h-19)
}

export function streetPart(kind,w,h,i=0) {
  const fixture=architecture(kind,w,h,i)
  if(fixture) return fixture
  let art
  switch(kind) {
    case 'bike':
      art=shadow(50,88,46,9)+e(22,68,16,24,'none','#514940',2)+e(78,69,17,24,'none','#514940',2)+
        [22,78].map(x=>repeat(6,j=>rotate(j*30,x,69,p(`M${x} 47v44`,'none','#888c75',.6)))).join('')+
        p('M22 68l14-30 16 31H22l24-15 17-12H36l-2-9m29 9 15 27-19-44 8-7 8 4m-17 8h10m-42 1 14 1','none','#8a443c',2.2)+
        p('M64 34h20l-4 20H69Z',paleWood,ink,1.1)+p('M69 38v12m5-12v13m5-13-1 13','none','#936c50',.8)+bolt(52,69); break
    case 'umbrella':
      art=shadow(54,92,34,7)+repeat(3,j=>rotate(j*13-13,49,64,
        p('M45 70V15q2-11 8-10 8 0 7 9','none',ink,2.9)+p('M42 60l7-43 9 45-9 19Z',tone(i+j)[1],ink,1.2)+p('M48 25v44','none',milk,1.15)))+
        p('M19 59h64l-9 27q-22 17-47 1Z',teal,ink,1.8)+e(51,59,32,9,'none',ink,2)+p('M30 65l4 19m9-17v21m12-21v22m15-23-4 19','none','#b3c5a9',1.4); break
    case 'pot':
      art=shadow(49,91,44,8)+p('M18 59h64l-10 34H29Z',boxPaper,ink,1.7)+e(50,63,32,11,'#775547',ink)+
        repeat(7,j=>{const x=16+j*11,y=20+j*13%25;return p(`M51 69Q${x} 36 ${x} ${y}`,'none','#557053',1.5)+rotate(j*29-60,x,y,scaled(x-13,y-12,26,26,sprig(50,50,tone(2+j%2)[2],j)))})+
        p('M24 69q25 13 50 1','none','#f2d19b',2); break
    default: throw new Error('Unknown storefront ' + kind)
  }
  // The tire and rim are drawn in the bicycle's own projected aspect.
  const aspect={bike:1.55,umbrella:.8,pot:1}[kind]
  return fitArt(w,h,art,aspect)
}

export function accessory(kind,w,h,i=0) {
  const [a,b,c]=tone(i)
  let art
  switch(kind) {
    case 'register':
      art=shadow(50,86,46,11)+poly([[3,61],[26,45],[94,43],[97,79],[84,91],[4,89]],teal,ink,2)+
        poly([[4,62],[27,45],[94,43],[83,63]],metal,ink,1.8)+r(9,69,72,13,'#b6b891',ink,1.7,3)+bolt(46,75)+
        p('M34 47V32h34v12','none','#4e6b61',6)+r(27,16,57,20,teal,ink,2,4)+r(33,21,45,10,'#333e3a',ink,1.2)+motifText(56,29,8,'18.50','#dfeaae')+
        repeat(8,j=>r(30+j*6,55-j*.55,4,4,j%3===0?'#aa6957':milk,ink,.65,1)); break
    case 'dish':
      art=shadow(50,85,45,13)+e(50,58,45,28,a,c,2)+e(50,52,38,18,b,c,1.7)+e(50,51,31,13,'#aac0ad',c,1.3)+
        repeat(6,j=>at(25+j*10,48+(j*7%13),e(0,0,9,6,j%2?'#d5ae6b':'#ded4a7',ink,1.2)+e(0,0,5,3,'none',ink,.75)+p('M-1-2v4','none',ink,.7))); break
    case 'scale':
      art=shadow(50,93,45,7)+p('M12 87V71q8-19 24-24V29h29v18q19 8 24 26v15Z',packColor(i),c,2)+
        e(50,67,16,15,milk,c,1.7)+p('M40 68q10-13 20 0M50 68l5-8','none',c,1.4)+
        p('M6 18q45-12 88 0l-7 10q-35 14-75 0Z',metal,ink,2)+e(50,17,44,10,'#b7c5b3',ink,1.55)+p('M18 16q30-9 57-1','none',milk,1.9); break
    case 'key':
      art=rotate(-28,50,50,e(27,50,19,17,a,c,2)+e(26,49,9,8,'none',c,2.4)+
        p('M44 45h48v9H79v12H67v-9H43Z',metal,c,2)+p('M47 48h41','none',milk,2)); break
    case 'pen':
      art=rotate(-35,50,53,p('M10 46h74q14 1 12 10-2 4-12 5H13L4 54Z',packColor(i),c,2)+
        p('M67 45h18q14 1 11 11-2 5-12 5H67Zm8 1v-5h16','none',c,2.2)+p('M16 50h47','none',milk,1.75)+p('M12 48 4 54l8 5Z',metal,c,1.5)); break
    case 'clip':
      art=rotate(i%2?-23:16,50,50,
        p('M32 52 26 24q-2-13 10-15h27q11 0 10 13L68 52','none',c,8)+
        p('M36 48 31 24q-2-8 6-9h25q7 0 6 8l-4 25','none',milk,3)+
        p('M25 45h51l16 29-10 14H18L8 75Z',packColor(i),c,3)+
        p('M11 74h78l-7 13H18Z',metal,c,2.4)+p('M30 51h42M21 80h60','none',milk,2.3)); break
    case 'hook':
      art=p('M41 14h22v16l-6 4v42q1 12 17 6L86 67l5 4-8 18q-22 19-38-2V34l-4-4Z',metal,c,2)+bolt(52,23)+p('M47 35v44','none',milk,2); break
    case 'tag':
      art=rotate(i%2?11:-7,50,50,p('M14 26 34 11h53l2 79H13Z',a,c,2)+e(36,24,4.7,4.7,milk,c,1.4)+
        p('M35 23q6-17 21-18','none',c,1.9)+sprig(50,54,c,i)+fineLocal(35,70,31,c)); break
    case 'sign':
      art=shadow(48,93,43,7)+poly([[21,17],[80,13],[91,92],[19,92],[9,82]],wood,ink,2.1)+
        poly([[22,16],[78,13],[75,78],[15,81]],teal,ink,2)+r(25,25,45,42,'none','#cabe92',1.55)+
        motifText(46,43,14,'SALE','#fff0c6')+motifText(46,58,10,'2 / $5','#fff0c6')+p('M80 18l8 68m-73-8 60-3','none','#edcc98',2.1); break
    case 'bag-handle':
      art=shadow(49,94,41,6)+p('M32 49V23q0-16 17-16 17 1 17 14l2 26h-6l-3-23q-2-10-12-10-12 0-10 11v22Z',boxPaper,c,1.55)+
        p('M14 36l71-1 5 53-12 10-63-7Z',boxPaper,c,2)+p('M75 45l10-10 5 53-12 10Z',b,c)+
        p('M23 44l-2 40m5-42 32 1','none',milk,1.7)+sprig(47,66,c,i)+bolt(33,42)+bolt(65,42); break
    case 'wrapping':
      art=rotate(-15,50,49,p('M14 45l62-19 18 8-2 30-64 22-15-8Z',boxPaper,c,2)+
        p('M14 45l16 9 64-20m-67 21 1 29m-8-26 5 6v11','none',c,1.6)+
        p('M41 37l14 8-3 31 13-5 4-30-12-9Z',packColor(i),c,1.7)+sprig(70,57,c,i)); break
    case 'strap':
      art=rotate(i%2?25:-20,50,50,p('M9 48q33-17 80-.5l-1 13q-39-14-78 1Z',boxPaper,c,1.8)+
        p('M13 52q41-14 72 0','none',milk,1.8)+r(67,40,13,20,metal,c,1.25,3)); break
    case 'slip': return receipt(w,h,i,['LOT','LIST','PAID','NOTE'][i%4])
    case 'price': return price(w,h,i)
    default: return goods(kind,w,h,i)
  }
  const aspect={register:1.25,dish:1.46,scale:1.10,key:1.33,pen:1.43,clip:1.07,hook:.76,tag:.89,
    sign:.95,'bag-handle':.85,wrapping:1.33,strap:1.45}[kind]
  return fitArt(w,h,art,aspect)
}
const packColor=i=>'url(#pack'+(i%8)+')'
const fineLocal=(x,y,w,c)=>repeat(3,j=>p(`M${x} ${y+j*4}h${w-j*4}`,'none',c,1.1))
