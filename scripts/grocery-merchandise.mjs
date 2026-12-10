import { at, bolt, e, g, goods, grain, ink, motifText, p, paleWood, poly, r, rotate, repeat, shadow, wood } from './grocery-illustration.mjs'

const seam='#73503a'
const warm='#ebc590'
const woodEdge='#5e4838'
const highlight='#f6ddad'
const stroke=(d,color=seam,width=1.1,opacity=1)=>p(d,'none',color,width,`opacity="${opacity}"`)
const knot=(x,y)=>e(x,y,7.8,2.1,'none','#845d43',.95)+e(x,y,3.8,1.1,'#a77a52','none')
const screw=(x,y)=>bolt(x,y)+stroke(`M${x-1} ${y+1}l2-2`,highlight,.60)
const contact=(x,y,w,h)=>shadow(x,y,w,h)

export function orangeStand() {
  return contact(93,151,95,16)+
    poly([[9,60],[41,30],[186,46],[153,77],[153,156],[10,145]],wood,woodEdge,2.6)+
    poly([[153,77],[186,46],[186,123],[153,156]],'#8f5f42',woodEdge,2.3)+
    poly([[9,60],[41,30],[186,46],[153,77]],paleWood,woodEdge,2.4)+
    poly([[16,60],[43,36],[175,47],[151,69]],'#ae8055',woodEdge,1.5)+
    stroke('M25 57l124 11m-113-20 121 12m-110-18 120 11',warm,1.1,.72)+
    p('M8 57l145 15v17L9 73Z','#bf8c59',woodEdge,2.1)+
    p('M153 72l33-29v15l-33 31Z','#936144',woodEdge,1.7)+
    p('M18 82l123 13v47L18 130Z','#4b493a',woodEdge,2.2)+
    poly([[19,119],[49,105],[142,118],[141,143],[18,132]],'#aa8357',woodEdge,1.8)+
    stroke('M26 122l110 12m-105-17 104 11m-113-34 116 12','#d1af7a',1.1,.58)+
    p('M9 76l10 1v58l122 12V87l12 2v67L9 145Z',paleWood,woodEdge,2)+
    stroke('M13 84v56l134 13M157 140l26-22m-26 9 26-23m-26 10 26-23',highlight,1.35,.75)+
    grain(28,67,99)+knot(57,70)+knot(116,146)+screw(16,79)+screw(147,90)+screw(14,137)+screw(148,149)
}

export function angledCrate() {
  return contact(102,133,102,19)+
    p('M33 68l20-3-4 67-13 12-13-6ZM157 75l22-9 16 58-14 14-10-4Z',wood,woodEdge,2.4)+
    p('M174 87l-127 33-15-11 130-36Z','#a68158',woodEdge,1.6)+
    stroke('M39 129l9-47m130 46-12-43m-116 28 119-31',highlight,1.7,.78)+
    poly([[9,55],[48,12],[202,26],[175,89]],paleWood,woodEdge,2.7)+
    poly([[18,55],[52,20],[192,32],[168,78]],'#745641',woodEdge,1.8)+
    poly([[35,58],[59,28],[184,38],[167,72]],'#aa815a',woodEdge,1.4)+
    stroke('M42 52l131 13m-118-23 120 12m-106-20 109 12',warm,1.15)+
    poly([[9,55],[18,55],[168,78],[175,89],[174,99],[9,75]],paleWood,woodEdge,2.5)+
    poly([[202,26],[202,43],[174,99],[175,89]],wood,woodEdge,2)+
    stroke('M13 60l153 22m-150-13 151 22m8-7 23-47',highlight,1.5,.84)+
    stroke('M18 73l140 21M56 17l134 13M29 46l18-20','#9d6d4b',1.2)+
    screw(16,69)+screw(165,90)+screw(190,47)+screw(52,17)
}

export function lowBasket() {
  return contact(80,62,72,13)+
    e(80,36,75,32,'#5d4939',woodEdge,2.1)+e(80,33,70,27,'#a87b51',woodEdge,1.65)+
    repeat(6,j=>e(80,33,16+j*8,6+j*3.5,'none','#d9ad76',1.1,'opacity=".78"'))+
    p('M5 33q76 35 150-1l-10 23q-66 32-130 0Z','#b58758',woodEdge,2.2)+
    repeat(12,j=>{
      const x=13+j*12,y=43+16*(1-((j-5.5)/5.7)**2)
      return stroke(`M${x} ${y-3}l${j<6?3:-3} 15m2-13 1 10`,j%2?'#edc58c':'#91643f',1.25)
    })+
    stroke('M8 37q69 34 145-2M12 45q69 32 136-2M15 52q64 32 131-2','#e9bc80',1.8)+
    stroke('M8 32Q21 5 76 6q55-1 76 24','#e7bd83',2.2)
}

function orange(cx,cy,radius,variant) {
  const colors=['#e99a48','#edac54','#d97738','#dd883d','#f3b75a']
  const form=p(`M${-radius} 2Q${-radius*.99} ${-radius*.83} -2 ${-radius}q${radius*.94} -1 ${radius+2} ${radius-1}q1 ${radius*.85} ${-radius*.71} ${radius}q${-radius*.63} 3 ${-radius*1.09} ${-radius*.67}Z`,
    colors[variant%colors.length],'#8b4f35',1.0)
  return at(cx,cy,
    contact(.8,radius*.75,radius*1.1,radius*.54)+form+
    e(-radius*.31,-radius*.44,radius*.41,radius*.28,'#ffd47d','none',0,'opacity=".62"')+
    e(-.5,-radius*.70,2,1.3,'#82674a','none')+
    (variant%3===0?p(`M0 ${-radius*.74}q4-7 10-6-2 6-9 8Z`,'#728854','#5e7150',.9):'')+
    repeat(7,k=>e(-radius*.64+(k*5)%Math.max(4,radius*1.4),-radius*.18+k*2%Math.max(4,radius),.42,.43,
      k%3===0?'#ffe7a0':'#a96642','none')))
}

function apple(cx,cy,s,variant) {
  const color=['#a8a868','#bdb172','#d48c60','#87a269'][variant%4]
  return at(cx,cy,contact(.4,s*.8,s*1.12,s*.48)+g(p('M0-7C-13-17-18-5-14 4q4 13 14 9 10 4 15-9 5-14-6-14-5-1-9 3Z',
    color,'#765944',1.2)+p('M0-7q-10-9-12 3 1 5 7 0Z','#e0c986','none')+
    stroke('M1-6q-1-5 3-10','#5b5639',1.8)+
    (variant%2?p('M3-13q6-7 12-5-4 7-12 5Z','#78864c','#65794f',1):'')+
    stroke('M-11 6q3 5 6 5m14-13 2 2','#edcf90',.86,.72),`scale(${s/15})`))
}

export function oranges() {
  const rows = [[33,17,6],[24,29,7],[15,41,8],[24,52,7]]
  return contact(79,50,69,15)+rows.map(([left,y,count],row)=>repeat(count,i=>
    orange(left+i*17+(i%2),y+(i*7+row*2)%5,7+(i*3+row)%3,i+row*3))).join('')
}

export function pickedApples() {
  return contact(46,44,43,11)+
    [[16,24,8],[31,19,8],[47,21,8],[64,25,8],[82,28,7],[23,36,8],[39,38,9],
      [56,43,8],[72,40,8],[88,39,7],[54,32,8]]
      .map(([x,y,size],i)=>apple(x,y,size,i)).join('')
}

export function scatteredFruit(which) {
  return which==='orange'?orange(11,12,7,3):apple(13,16,8.5,3)
}

export function liner() {
  return poly([[6,23],[39,3],[152,11],[141,25],[153,31],[136,50],[8,40]],'#e9cba1','#986c4b',1.8)+
    poly([[14,23],[48,9],[140,14],[129,25],[141,32],[133,45],[17,37]],'#f1dcb4','#bb956d',1.15)+
    p('M141 25l-13 5 13 2m-118-8 27-13m-24 24 70 5 16-4m-65-12 25 6m34-16 22 2','none','#aa835c',1.1)+
    p('M119 26l25 4-13 16-18-3-4-5Z','#f9e6bd','#aa835c',1.1)+
    stroke('M115 37l13 3m-78-21 14 1m-11 5 20 2',seam,.88,.67)
}

export function pears() {
  return contact(35,34,31,8)+repeat(5,i=>{
    const x=13+(i%3)*21+(i<3?0:10),y=i<3?17:29
    return at(x,y,p('M-9 3q4-7 5-13 5-6 10 1l1 7q8 8 2 12-10 5-18 0Z',
      ['#bcb56c','#a1a463','#cfb777'][i%3],'#7b633d',1.15)+stroke('M1-10l3-6M-6 5q-2 3 1 4','#866644',1.1)+
      e(-2,-5,2,3,'#e3ca86','none'))
  })
}

export function priceClip(value, paper='#f4ddaa') {
  return at(3,3,rotate(-7,15,12,p('M2 4L35 2 37 23 2 25Z',paper,'#886247',1.35)+
    p('M4 19l30-2m-28 5 20-2','none','#b48e68',.75)+p('M23 1l10-1 1 6-7 1Z','#758070','#5e604c',1)+
    motifText(17,16,11,value,'#734738')+p('M-1 6l5 1v9l-5 1Z','#ab8e64','#806044',.8)))
}

export function fruitNet() {
  return contact(23,29,19,7)+
    p('M15 6q-3-3 1-6l6 5 5-4 4 5-4 2q12 2 16 16-2 13-22 13Q5 35 3 24l12-16Z','#d3a46c','#865d45',1.1)+
    [[14,18,7],[28,17,7],[21,27,7],[34,26,5],[9,27,4]].map(([x,y,s],i)=>orange(x,y,s,i)).join('')+
    repeat(5,j=>stroke(`M${11+j*5} 9q${j*2-12} 14 ${-6+j*7} 25m0-22q${10-j*1.7} 10 ${7-j*5} 22`,'#f7cf96',.9,.84))+
    p('M17 7q8 5 13 0l-2-3-10 1Z','#9e7151','#73503a',1)
}

export function receivingBox() {
  return contact(50,72,50,12)+
    poly([[7,31],[24,15],[90,14],[102,32],[95,67],[26,77],[10,64]],'#c58e59',woodEdge,2)+
    poly([[10,31],[29,19],[87,18],[97,32],[79,45],[21,45]],'#685342',woodEdge,1.65)+
    poly([[25,33],[35,25],[83,25],[91,32],[76,40],[27,40]],'#9d7654','#785b46',1.15)+
    p('M7 30L3 17 18 4 26 16Zm82-16 5-10 14 15-6 14Z','#d6a570',woodEdge,1.6)+
    poly([[8,33],[25,44],[86,43],[98,34],[95,66],[27,77],[11,65]],'#cf9f6c',woodEdge,1.6)+
    poly([[86,43],[98,34],[95,66],[86,69]],'#a9764b',woodEdge,1.1)+
    p('M13 39l15 9 54-1m-52 1-1 25m-13-16 6 4m-5 2 6 2','none','#f0c58c',1.35)+
    motifText(59,64,7,'SAT / GOODS','#7e5540','letter-spacing="1.0"')+
    p('M36 50h13l-2 22-11 2Z','#e4c18b','#ae825d',.8)+
    stroke('M16 9l4 6m72-4 6 8m-62 15 42-1',seam,.94)
}

export function sealedCase() {
  return contact(62,107,58,11)+
    poly([[6,30],[32,7],[121,16],[98,39],[98,109],[7,99]],'#c18e62',woodEdge,2.3)+
    poly([[6,30],[32,7],[121,16],[98,39]],'#e4b585',woodEdge,1.8)+
    poly([[98,39],[121,16],[121,86],[98,109]],'#a87852',woodEdge,1.75)+
    p('M45 9l12 1-24 24-11-1Zm21 4 12 1-22 23-12-1Z','#f0d19f','#ad835e',1)+
    p('M27 33l12 2v18l-12-1Z','#eace9b','#b2875d',1)+
    stroke('M12 37l80 8M12 94l80 9M104 45l13-14M105 83l11-11',highlight,1.4,.75)+
    r(56,56,29,21,'#f3dcaf','#936b53',1.1,1)+motifText(71,68,7,'WKND','#79533c')+
    stroke('M62 71h17M15 77l2 10 13 2m75-45v31','#8f624a',1.2)
}

export function sodaBatch() {
  return repeat(6,i=>{
    const x=1+i*13+(i%2)*1,y=i%2?3:0
    return at(x,y,goods(i%2?'soda':'bottle',17,35,[2,4,1,7,0,3][i]))
  })
}

export function foldedFlap() {
  return p('M6 12L30 4 92 5 82 22 65 34 3 29Z','#e2b582',woodEdge,1.75)+
    poly([[12,12],[32,7],[87,8],[80,19],[64,30],[8,26]],'#c88d5f','#a67651',1.1)+
    p('M40 6l8 1-10 22-9-1Z','#ead0a0','#b28d64',.94)+
    stroke('M12 12l67 6m-63 3 47 4m7-14 8 1','#865c43',1,.7)+
    stroke('M6 27l57 5 16-11','#f0c58e',1.55)+
    p('M57 25l8-11 7 1-9 10Z','#947053','#79513b',.8)
}

export function packingSlip() {
  return rotate(8,14,17,p('M6 1h21l-1 32-4-3-4 3-4-3-4 3-5-3Z','#f8e3b9','#975f45',1.22)+
    p('M11 2h12v5H11Z','#9d9a77','#736747',1)+motifText(16,13,5.1,'WKND','#7d4e3c')+
    stroke('M9 16h13m-13 4h10m-10 4h13','#aa7857',.75)+
    p('M17 24l3 3 5-6','none','#885345',1.1))
}
