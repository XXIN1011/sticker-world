import { readFile, writeFile } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'

const root = new URL('../public/bakery/', import.meta.url)
const scene = JSON.parse(await readFile(new URL('../src/bakery/scene.json', import.meta.url), 'utf8'))
const svg = (w,h,markup) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#bbcaad"/><stop offset="1" stop-color="#e7d2a7"/></linearGradient>
<linearGradient id="stucco" x2="0" y2="1"><stop stop-color="#f3d8a0"/><stop offset="1" stop-color="#d5a66f"/></linearGradient>
<linearGradient id="glass" x2="0.55" y2="1"><stop stop-color="#38594b"/><stop offset=".59" stop-color="#2e493e"/><stop offset="1" stop-color="#6a6950"/></linearGradient>
<linearGradient id="wood" x2="0" y2="1"><stop stop-color="#c58750"/><stop offset="1" stop-color="#75472f"/></linearGradient>
<linearGradient id="teal" x2="0" y2="1"><stop stop-color="#6d9179"/><stop offset="1" stop-color="#345b49"/></linearGradient>
<linearGradient id="leaf" x2="1" y2="1"><stop stop-color="#9fac66"/><stop offset="1" stop-color="#3e634a"/></linearGradient>
<linearGradient id="bread" x2=".42" y2="1"><stop stop-color="#f9d277"/><stop offset=".54" stop-color="#d89242"/><stop offset="1" stop-color="#a25431"/></linearGradient>
<linearGradient id="gold" x2=".3" y2="1"><stop stop-color="#f5d190"/><stop offset="1" stop-color="#aa6a39"/></linearGradient>
<linearGradient id="clay" x2="0" y2="1"><stop stop-color="#c57b5c"/><stop offset="1" stop-color="#a35441"/></linearGradient>
<linearGradient id="linen" x2="0" y2="1"><stop stop-color="#fff0d4"/><stop offset="1" stop-color="#dcad89"/></linearGradient>
<pattern id="gingham" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#f4dabc"/><path d="M0 0H8V16H0ZM0 0H16V8H0Z" fill="#bd715b" opacity=".58"/><path d="M0 0H8V8H0Z" fill="#ae604a" opacity=".38"/></pattern>
<pattern id="brick" width="124" height="48" patternUnits="userSpaceOnUse"><path d="M0 1H124M0 25H124M0 1V25M62 25V48" stroke="#aa7955" stroke-width="1.3" opacity=".27"/><path d="M4 4H60M67 28H113" stroke="#fbdfa9" stroke-width="2" opacity=".4"/></pattern>
</defs>${markup}</svg>`

const rect = (x,y,w,h,fill,stroke='none',rx=0,sw=1.4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const ellipse = (x,y,rx,ry,fill,stroke='none',sw=1.3) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const path = (d,fill='none',stroke='none',sw=1.6,extra='') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const group = (body, transform='', extra='') => `<g transform="${transform}" ${extra}>${body}</g>`
const many = (length, fn) => Array.from({length}, (_, i) => fn(i)).join('')
const type = (value,x,y,size,fill,tracking=0) => `<text x="${x}" y="${y}" fill="${fill}" text-anchor="middle" font-family="Georgia" font-weight="bold" font-size="${size}" letter-spacing="${tracking}">${value.replaceAll('&', '&amp;')}</text>`
let seed = 88793
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const irregular = (w,h,count) => many(count, () => {
  const x = random()*w, y = random()*h
  return ellipse(x.toFixed(2),y.toFixed(2),(0.3+random()*1.3).toFixed(2),(.2+random()*.65).toFixed(2),random()>.54?'#fff1c8':'#6b553e')
})

const trim = (x,y,w,h) => rect(x,y,w,h,'url(#teal)','#324e40',2,2)+path(`M${x+3} ${y+2}h${w-6}`,'none','#9ab099',1.3)
const grain = (x,y,w) => path(`M${x} ${y}q${w*.2} -3 ${w*.5} 0t${w*.5} -1`,'none','#e2ac70',1.2,'opacity=".52"')
const loaf = (w,h) => path(`M4 ${h*.7}Q4 ${h*.35} ${w*.24} ${h*.2}Q${w*.42} -6 ${w*.65} 8Q${w-1} 8 ${w-2} ${h*.69}q-3 ${h*.3} -29 ${h*.27}Q9 ${h} 4 ${h*.7}Z`,'url(#bread)','#97522e',1.8)
  +path(`M${w*.1} ${h*.74}Q${w*.44} ${h*.94} ${w*.92} ${h*.72}`,'none','#facd7f',1.4)
  +many(4,i=>path(`M${w*(.20+i*.16)} ${h*.44-i%2*3}q9 -10 16 -11`,'none',i%2?'#fff0bb':'#f6d38f',2.4))
const flower = (x,y,color,scale=1) => group(many(7,i => group(ellipse(0,-5,2.6,4.2,color,'#a36c50',.45),`rotate(${i*360/7})`))+ellipse(0,0,2.5,2.45,'#cb852f'),`translate(${x} ${y}) scale(${scale})`)
const pot = (x,y,w,h,fill='url(#clay)') => path(`M${x} ${y}h${w}l-${w*.12} ${h}h-${w*.76}Z`,fill,'#743f35',1.55)
  +rect(x-2,y-7,w+4,11,fill,'#8f5541',2,1.7)+path(`M${x+4} ${y+5}l4 ${h-8}m9-${h-8} 2 ${h-8}`,'none','#e6a477',1.5,'opacity=".54"')
const herb = (x,y,w,h,n) => many(n,i=>{
  const nx = x + w * (.25+i*.34%1-.45), ny=y-h*(.37+i*.39%1)
  return path(`M${x} ${y}Q${x+(nx-x)*.6} ${ny+1} ${nx} ${ny}`,'none','#5e7750',1.25)
    +many(4,j=>group(path('M0 0q-11-7-12-15 10 0 12 15m1-2q2-13 11-16 2 10-11 16','url(#leaf)','#557051',.64),
      `translate(${nx+(x-nx)*j/5} ${ny+(y-ny)*j/5}) scale(${.42+j*.12}) rotate(${(i%3-1)*23})`))
})
const wheat = (x,y,angle,scale=1) => group(path('M0 27Q1 13 0 0','none','#dbb96b',1.5)
  +many(5,i=>path(`M0 ${5+i*3}q-6 0-7-5 6 0 7 5q6-4 8-1-2 4-8 1`,'#e7c07a')), `translate(${x} ${y}) rotate(${angle}) scale(${scale})`)
const paved = many(5,(j) => many(11,(i) => {
  const x=i*76-(j%2)*38-20, y=518+j*21
  return path(`M${x} ${y}q33 -2 72 1l-2 16q-34 2 -72 -1z`,['#c4a58b','#dbc1a1','#e7c9a6','#bca58a'][(i+2*j)%4],'#f1d1aa',1.4)
}))
const branches = (x,y,scale,flip=1) => group(many(31,i => {
  const angle=i*2.39, rr=13+i*2.4
  const lx=Math.cos(angle)*rr, ly=-Math.sin(angle)*rr*.68
  return path(`M0 58Q${lx*.4} ${ly*.2} ${lx} ${ly}`,'none','#6b6a45',1.1)+group(path('M-11 2Q-6 -8 11 -4Q7 7 -11 2Z',['#81905d','#70835b','#a0a36b','#a3ac73','#577653'][i%5],'#657b50',.65),`translate(${lx} ${ly}) rotate(${i*46}) scale(${.8+i%4*.14})`)
}),`translate(${x} ${y}) scale(${scale*flip} ${scale})`)
const base = rect(0,0,720,600,'url(#sky)')
  +path('M0 170L70 128 108 163V523H0Z','#d9b88c','#a68461',2)
  +path('M0 209L76 177V522H0Z','#ead0a2')+rect(6,263,47,88,'#8b9b7b','#ae8862',2,6)
  +path('M624 177l96-31v375h-96z','#b9a285','#9a8165',2)+rect(656,233,64,286,'#c7ab86')
  +many(8,i=>path(`M652 ${230+i*38}H720`,'none','#aa9275',2))
  +rect(63,40,595,487,'#6a5340','none',5)
  +rect(69,49,582,474,'url(#stucco)','#755941',2,2.5)+rect(69,173,582,342,'url(#brick)')
  +rect(70,72,581,99,'#d3a477')+rect(76,81,571,84,'#ead0a0','#b78d63',2,2)
  +rect(66,45,589,24,'url(#teal)','#354e42',2,2)+path('M68 48h584M62 70h598','none','#b6ad7c',3)
  +many(19,i=>rect(79+30*i,55,19,7,'#849579','#344f3f',1,1))
  +rect(83,165,557,17,'#aa7954')+rect(73,176,579,9,'#e3b986','#9d7553',0,2)
  +rect(82,195,18,322,'#c89e75')+rect(626,194,16,321,'#d5ac81')
  +path('M87 185v330M633 185v330','none','#f1cf99',2)
  +path('M111 294Q111 278 129 278H432Q451 278 451 296V487H111Z','url(#glass)','#aa7954',8)
  +path('M124 343l111-47h38L124 363m87 7 132-74h18L230 376m91 9 120-54v11l-99 42','#a9bc98','none',0,'opacity=".14"')
  +path('M126 389h310M126 422h310','none','#b69064',3,'opacity=".36"')
  +path('M473 517V316q0-28 27-28h92q22 0 22 26v203Z','#c08c63','#aa7955',5)
  +rect(95,476,360,43,'#b68964')+rect(98,485,357,31,'url(#brick)')
  +path('M0 516Q159 509 325 515T720 514V600H0Z','#c5a385')+paved
  +path('M1 560Q185 546 357 554T719 545','none','#776357',1.2,'opacity=".35"')
  +many(13,i=>path(`M${(i*137)%711} ${532+i%5*13}q1-6-3-8m3 8q5-8 8-7`,'none','#968965',1.3))
  +path('M58 516h601','none','#907458',5)
  +branches(3,159,1.6)+branches(713,187,1.42,-1)+branches(-7,472,.95)+branches(718,477,.83,-1)
  +group(irregular(720,600,2800),'','opacity=".13"')
  +path('M0 0H720V600H0Z','none','#9c8269',5)

const art = {
  window: path('M4 195V25Q4 6 24 5H326Q346 6 346 23V195ZM19 175H331V26Q331 19 324 19H27Q19 19 19 28Z','url(#teal)','#344d3f',2.8,'fill-rule="evenodd"')
    +trim(171,17,10,166)+trim(16,91,317,9)+path('M19 174h312M10 27q0-15 16-15h297q15 0 16 14','none','#a2ad83',2)+trim(1,184,348,17),
  curtain: path('M7 12H315V89Q289 92 265 105Q250 66 256 27H63Q66 64 51 106Q29 94 7 94Z','url(#gingham)','#754c41',2.1)
    +path('M13 25Q27 36 53 30Q46 69 35 98M309 25q-22 10 -51 6 12 43 23 66','none','#81504a',2,'opacity=".53"')
    +path('M6 14Q26 34 45 17Q68 37 89 17Q111 37 133 17Q155 37 178 17Q200 37 223 17Q244 35 268 17Q290 35 316 15L316 7H6Z','url(#gingham)','#855647',1.55)
    +path('M5 8h312M12 77q19 4 45 11m205 0q28-9 51-12','none','#f3d592',2.8),
  counter: path('M13 19H337V96H13Z','url(#teal)','#374e3b',2)+rect(20,26,310,65,'#52705a','#324d41',2,2)
    +many(4,i=>rect(28+i*75,37,66,42,'#63806a','#3b5646',4,2)+path(`M${32+i*75} 74v-32h58`,'none','#91a082',1.2))
    +path('M13 4H337L348 13V24H3V13Z','url(#wood)','#614432',2.2)
    +path('M6 12h339M17 6h314','none','#ecc48a',2)+grain(13,18,315)+trim(8,88,333,9),
  tray: ellipse(68,22,64,12,'#65462e','none')+ellipse(68,15,65,12,'url(#gold)','#7c5336',2)
    +ellipse(68,14,56,7,'#b27b4f','#f5ce85',1.4)+path('M9 16H3l2 6 12 2m110-8h7l-3 7-10 2','none','#9f7448',2.5),
  croissant: path('M3 28q-4-11 12-14Q19 5 26 7Q35 1 42 9Q52 9 53 18Q61 27 51 32l-8-7q-10 11-22 2l-10 8q-6 0-8-7Z','url(#bread)','#925235',1.4)
    +path('M13 15q-2 5 6 11m8-18q-4 11 4 22M38 7q7 6 4 16M48 13q0 6 6 11','none','#a55d33',1.7)
    +path('M18 15q0-4 6-5m6-1q5-3 8 2m5 3 4 3','none','#fbe1a0',1.6),
  bun: path('M3 26Q2 16 11 11Q18 3 28 5q16 2 18 15q5 11-8 14q-18 4-32-2z','url(#bread)','#905234',1.5)
    +path('M5 29q16 7 37-1M10 17q6-8 18-8','none','#f0bd69',1.3)
    +many(11,i=>group(ellipse(0,0,1.6,.62,'#ffedbd'),`translate(${11+(i*7)%30} ${12+(i*5)%13}) rotate(${i*57})`)),
  cup: path('M31 12c18-7 22 19 4 21l-3-4c12-1 14-14 0-13z','#edf4d1','#4c6957',1.2)
    +path('M4 10h32v12q0 14-15 16Q4 37 4 23z','url(#teal)','#425d4c',1.6)
    +ellipse(20,10,16,6,'#e8e7c6','#4b6d55',1.4)+ellipse(20,10.8,12.2,3.4,'#704b32')
    +path('M10 18v7q1 4 5 5m4-1q4-1 5-5','none','#c2d4aa',1.3),
  sign: path('M11 17h25L52 5h201l15 12h24l9 10v36l-13 11H18L3 63V27Z','url(#teal)','#5b4933',3)
    +path('M13 25h29L56 13h191l17 12h27v36l-8 5H20l-7-5Z','none','#dcbb79',1.45)
    +wheat(37,28,-24)+wheat(44,29,24)+wheat(267,28,24)+wheat(260,29,-24)
    +type('BAKERY',153,46,32,'#f9e2aa',4)+type('•  BREAD & BUTTER  •',152,61,8,'#f3d291',2.3),
  awning: path('M29 3H535L565 73v20Q549 112 531 94q-21 20-39 0-18 20-37 0-18 20-36 0-19 20-37 0-17 20-36 0-19 20-37 0-18 20-36 0-18 20-37 0-18 20-37 0-18 20-36 0-18 20-36 0-19 20-37 0-18 20-37 0Q18 109 2 93V73Z','#eac89b','#725644',2.7)
    +many(15,i=>{
      const x=2+i*37.43, xt=29+i*33.7
      const fill = i%2===0 ? 'url(#teal)' : 'url(#linen)'
      return path(`M${xt} 4h33.7l${x+37.43-(xt+33.7)} 70v17q-17 22-37.43 0V74Z`,fill,'#735b47',.85)
        +path(`M${x+3} 80h30m-29 4v7`,'none',i%2===0?'#bed1a9':'#fff0cd',1.2)
    })
    +path('M28 4h508M3 74h561','none','#e4c599',2.45),
  door: path('M3 233V39Q3 3 38 3h65q38 0 38 36v194Z','url(#teal)','#40503c',3)
    +path('M14 225V39Q14 14 38 14h63q28 0 28 25v186Z','#62816b','#2d4e40',2.4)
    +path('M23 125V42q0-19 18-19h61q17 0 17 20v82Z','url(#glass)','#2b5142',4)
    +path('M29 79l90-43v11L29 92m12 25 75-33v12l-45 20Z','#a2b694','none',0,'opacity=".36"')
    +trim(67,24,10,101)+trim(20,82,103,8)+rect(23,142,96,23,'#5e8068','#355240',3,2)
    +rect(23,171,96,45,'#52755f','#355240',3,2)+path('M29 209v-33h84M29 159v-12h84','none','#839b7c',1.5)
    +ellipse(108,139,6,9,'url(#gold)','#6e5239',1.2)+path('M108 138h-13','none','#d2ac65',3)
    +rect(1,227,143,9,'url(#wood)','#684d38',2,1.5),
  bag: path('M6 19Q0 3 15 8q9 4 14-1h24l4 73H8Z','#d7a774','#836044',1.7)
    +path('M44 15l9-7 5 72-14-6Z','#b78354','#8e694b',1.1)
    +path('M12 20v55m5-51 6 7m-13 39 35 2m-29-50 13-4','none','#f8d398',1.4)
    +wheat(24,36,-13,.77)+type('FRESH',26,68,7,'#704d35',.95),
  mat: path('M9 2h119l8 20H2Z','#9f724d','#66503a',1.7)+path('M13 6h111l4 12H9Z','#c19360','#efc485',1.1)
    +many(29,i=>path(`M${12+i*4} 7l-2 10m4-10 1 2`,'none','#947553',.6))+type('WELCOME',69,16,8,'#654535',1),
  planter: ellipse(52,111,45,7,'#765b4190')
    +herb(53,86,100,76,22)+pot(25,83,56,29)
    +path('M24 97q23 4 58 0m-55 6q21 4 51 0','none','#963f34',1),
  lamp: path('M64 18Q52 4 35 21l-8 17','none','#6c5436',5)
    +rect(59,8,7,38,'url(#gold)','#705539',2,1.4)
    +path('M13 50h40l-6 36H20Z','#e9bb70','#725435',2)
    +path('M21 57h22l-5 22H25Z','#ffdea0')
    +path('M33 51v34m-6-48 6-7 7 7m-8 51v8','none','#805e36',2.4)
    +path('M8 51q7-14 25-15 18 1 26 15Z','url(#gold)','#745638',2),
  shelf: path('M3 4h277v12H8L3 12z','url(#wood)','#674736',1.9)+path('M7 8h269M25 16v7m233-7v7','none','#d6a669',2)
    +grain(11,12,255),
  chalk: path('M14 8 5 108h12l7-35 38 1 10 34h10L70 8Z','url(#wood)','#654d37',2)
    +rect(12,7,61,76,'#c99a68','#77583c',4,2)+rect(17,12,51,65,'#314739','#583e31',2,1.3)
    +type('TODAY',42,30,9,'#efe3b4',.7)
    +path('M22 36h42M25 52q4-12 18-8 12-3 16 7-16 11-34 1m9-7 4 7m8-7 4 6m-23 13h30','none','#e9d9a6',1.25)
    +path('M15 81h55M18 9h46','none','#edc18b',1.4),
  basket: ellipse(59,19,56,12,'#a66f42','#805337',1.65)
    +ellipse(59,16,51,8,'#6e4c33')
    +path('M5 19q54 14 109 0-4 22-14 26-37 11-80 1-13-5-15-27Z','url(#gold)','#845a3c',2)
    +many(16,i=>path(`M${12+6.3*i} 24q6 8 1 18m2-16 4 9`,'none','#9d703e',1))
    +path('M11 28q48 14 96 0m-91 9q42 12 88 0M8 23q50 15 101 0','none','#f1c588',1.65),
  baguettes: group(path('M8 61Q0 30 5 12q5-13 11-2 10 18 7 50-1 21-9 16-5-2-6-15Z','url(#bread)','#955431',1.5)
    +many(4,i=>path(`M${7+i} ${23+11*i}q6-6 11-5`,'none','#ffe5a0',2.6)),'translate(14 -1) rotate(-14 12 38)')
    +group(path('M10 63Q5 35 11 11q6-13 14-7 9 17 4 51-3 20-11 22-6-2-8-14Z','url(#bread)','#92532f',1.5)
    +many(4,i=>path(`M${13-i%2} ${22+11*i}q6-7 12-7`,'none','#ffe2a1',2.7)),'translate(25 2) rotate(16 19 36)'),
  jam: path('M7 13h31l4 29q-5 6-20 6T3 42Z','#a54841','#6b4435',1.6)
    +rect(9,21,26,17,'#f4d4a2','#935139',3,1.1)+rect(5,5,35,10,'url(#gingham)','#965d45',3,1.55)
    +path('M17 28q4-6 10-1 2 3-4 8-6-2-6-7Z','#b85946')+path('M21 25q-2-4-4-3m4 3 5-3','none','#527254',1),
  loaf: loaf(77,44),
  cookies: path('M8 17Q5 16 7 9l9-1 2-5h13l2 5 9 1q3 5-1 9l5 38q0 7-9 8H13q-9-1-9-8Z','#c0c49b','#687452',1.6)
    +many(5,i=>group(ellipse(0,0,8.4,7,'url(#bread)','#88563c',1)+ellipse(-2,-2,1,1,'#6b4735')+ellipse(3,2,1,1,'#6b4735'),`translate(${13+(i*11)%25} ${31+(i*9)%27}) rotate(${i*24})`))
    +rect(6,14,37,7,'#8a845f','#737553',2,1)+path('M9 28 8 51m6-25-1 7M11 18h27','none','#f5ebc1',2),
  herb: herb(34,60,60,46,13)+pot(16,57,37,25,'url(#linen)'),
  hanging: path('M2 12h45l10 13M12 12V5m29 8 6 19m-7-15-6 15','none','#554c37',2.75)
    +path('M10 52q0-9 13-12l14 1 5-7 5 7h13q15 2 14 10v25q-4 13-18 13H28q-14 0-18-13Z','url(#teal)','#594933',2)
    +path('M16 54q0-7 12-8h30q9 2 9 9v17q-2 10-11 10H27q-10-2-11-10Z','none','#dbb87a',1)
    +path('M27 66q2-8 15-7 11-2 16 7-5 6-17 6-13 0-14-6Zm12-7-4 7m12-7-3 7','none','#eed296',1.5),
  bell: path('M19 2v6m-9 9Q8 4 22 5q12 1 11 14l6 11Q24 38 4 31Z','url(#gold)','#775839',1.7)
    +path('M10 28q9-3 25 0M15 22q1-11 5-11','none','#f9d99d',1.7)+ellipse(22,36,3.5,3.9,'#a66e41','#6d5036',1),
  hours: path('M10 23 36 4l30 20','none','#e7cf95',1.8)+path('M4 26q2-7 10-7h47q9 0 10 8l-3 25q-1 4-9 5H15q-9-1-10-6Z','url(#wood)','#593e2e',1.6)
    +path('M11 25h54m-54 26h51','none','#f5c787',1.35)+type('OPEN',38,43,15,'#ffebbe',1.5),
  crate: path('M2 7h71l17 6v27l-17 7H2Z','url(#wood)','#6e4b36',1.8)
    +path('M3 7 19 2h60l11 11H16Z','#d6a36c','#815739',1.3)+path('M3 21h70l16-3M3 32h70l16-4M73 15v31','none','#754c34',2)
    +grain(6,16,61)+grain(6,27,61)+grain(6,39,61)
    +many(6,i=>ellipse(8+(i%2)*56,17+Math.floor(i/2)*11,1.4,1.4,'#6f4e37')),
  flowers: herb(46,63,82,58,13)
    +many(11,i => flower(16+(i*23)%63,14+(i*19)%40,['#e7c08b','#cd816e','#f8e4a9'][i%3],.72+i%4*.12))
    +pot(21,59,53,35),
  pastry: path('M5 21h49l-5 14q-6 6-20 6-17 0-21-6Z','url(#bread)','#845536',1.6)
    +many(11,i=>path(`M${10+i*3.5} 26l1 8`,'none','#964f32',1))
    +ellipse(29,20,25,9,'#e3a468','#945638',1.2)
    +many(8,i=>ellipse(11+(i*9)%35,12+(i*7)%10,4.2,4,['#933d41','#b85754','#69536c'][i%3],'#874840',.6))
    +path('M29 13q4-4 9-3-3 6-9 3Z','#78934e'),
}

async function render(w,h,body,scale=1) {
  return Buffer.from(new Resvg(svg(w,h,body),{
    fitTo:{mode:'width',value:w*scale}, font:{defaultFontFamily:'Georgia'},
  }).render().asPng())
}
const basePng = await render(scene.width,scene.height,base,2)
await writeFile(new URL(scene.base,root),await sharp(basePng).webp({quality:95}).toBuffer())
const images = new Map()
for (const piece of scene.pieces) {
  if (!art[piece.id]) throw new Error(`Missing illustration ${piece.id}`)
  const png = await render(piece.width,piece.height,art[piece.id],2)
  await writeFile(new URL(piece.image,root),png)
  images.set(piece.id,png)
}
// Illustrator's master layout, back to front. The playable scene can be checked
// against this independently authored composition.
const master = [
  ['sign',209,83], ['awning',76,179], ['shelf',153,363], ['basket',199,317],
  ['baguettes',224,278], ['jam',382,318], ['loaf',318,324], ['window',105,276],
  ['curtain',120,289], ['door',472,283], ['hanging',64,261], ['mat',478,521],
  ['counter',102,411], ['bell',468,355], ['lamp',588,267], ['hours',511,341],
  ['bag',292,353], ['cookies',275,381], ['tray',131,406], ['pastry',324,402],
  ['cup',360,403], ['croissant',143,396], ['bun',202,397], ['herb',401,361],
  ['crate',150,479], ['planter',44,419], ['flowers',151,414], ['chalk',615,432],
]
const layers = master.map(([id,x,y])=>({ input:images.get(id),left:x*2,top:y*2 }))
const baseWebp = await readFile(new URL(scene.base,root))
const reference = await sharp(baseWebp).composite(layers).webp({lossless:true}).toBuffer()
await writeFile(new URL(scene.reference,root),reference)
console.log(`Rendered ${scene.pieces.length} original sticker illustrations and scene art.`)
