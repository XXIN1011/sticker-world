import { Resvg } from '@resvg/resvg-js'
import { existsSync } from 'node:fs'

export const palette = [
  ['#edbe6a', '#a75c3c', '#722f2c'], ['#e8b7a0', '#b75950', '#70373f'],
  ['#bbc48a', '#64815b', '#3f5745'], ['#b3d2cb', '#528486', '#395967'],
  ['#e7d7a1', '#ad9055', '#765835'], ['#c8c4db', '#817ba3', '#574d70'],
  ['#f2dfb6', '#b7875c', '#835642'], ['#c5d6df', '#6389aa', '#3b5772'],
]
export const ink = '#59463d'
export const milk = '#fbebcc'
export const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
export const p = (d, f = 'none', s = ink, w = 1.5, extra = '') =>
  `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
export const r = (x, y, w, h, f, s = ink, sw = 1.5, rx = 2, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${extra}/>`
export const e = (x, y, a, b, f, s = ink, sw = 1.3, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${extra}/>`
export const poly = (coords, fill, s = ink, w = 1.7) => p('M' + coords.map(q => q.join(' ')).join('L') + 'Z', fill, s, w)
export const g = (str, transform = '', opacity = 1) => `<g transform="${transform}" opacity="${opacity}">${str}</g>`
export const at = (x, y, str) => g(str, `translate(${x} ${y})`)
export const rotate = (angle, x, y, str) => g(str, `rotate(${angle} ${x} ${y})`)
export const scaled = (x, y, width, height, art) => g(art, `translate(${x} ${y}) scale(${width / 100} ${height / 100})`)
export const motifText = (x, y, size, str, color = ink, extra = '') =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="Georgia" font-weight="700" text-anchor="middle" ${extra}>${str}</text>`
export const wood = 'url(#wood)'
export const paleWood = 'url(#pine)'
export const metal = 'url(#metal)'
export const teal = 'url(#teal)'
export const boxPaper = 'url(#kraft)'
export const fabric = 'url(#fabric)'

const gradient = (id, from, to, x2 = '.75', y2 = '1') =>
  `<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`
const defs = [
  ['wood','#bd865c','#81523c'], ['pine','#ecd0a0','#b58658'], ['metal','#e4ebdb','#849795'],
  ['teal','#7fa496','#3e6d66'], ['kraft','#dfb785','#af7b51'], ['fabric','#f0d6a1','#b79869'],
  ['plaster','#f5e7c5','#d3b296'], ['left-wall','#b59d88','#deb99a'], ['street','#d8cebb','#949c96'],
  ['floor','#ead2a8','#c8a784'], ['air','#faedcc','#e1cba7'], ['chill','#698786','#2e474e'],
  ['glass','#b4e5df','#6190a0'], ['awning','#c96c56','#a04540'], ['red','#bc6856','#844139'],
  ...palette.map(([a,b], i) => ['pack'+i,a,b]),
].map(v => gradient(...v)).join('') +
  '<radialGradient id="shade"><stop stop-color="#54453b" stop-opacity=".37"/><stop offset="1" stop-color="#54453b" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="sky-pool"><stop stop-color="#fff2bf" stop-opacity=".48"/><stop offset="1" stop-color="#fff2bf" stop-opacity="0"/></radialGradient>' +
  '<radialGradient id="room-pool"><stop stop-color="#826347" stop-opacity=".24"/><stop offset="1" stop-color="#826347" stop-opacity="0"/></radialGradient>' +
  '<pattern id="woven" width="7" height="6" patternUnits="userSpaceOnUse"><path d="M0 1h5M3 4h4M2 6V3M6 3V0" stroke="#704b38" stroke-width=".65" opacity=".42"/></pattern>' +
  '<pattern id="rib" width="5" height="8" patternUnits="userSpaceOnUse"><path d="M1 0v8" stroke="#906449" stroke-width=".8" opacity=".36"/></pattern>' +
  '<pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.17" fill="#795849"/><circle cx="6.1" cy="6.1" r=".58" fill="#f4d299"/></pattern>'
export const svg = (w, h, body, scale = 2) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`
const fontFiles = [
  'C:/Windows/Fonts/georgiab.ttf', '/System/Library/Fonts/Supplemental/Georgia Bold.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
].filter(file => existsSync(file))
const font = { fontFiles, loadSystemFonts: !fontFiles.length, defaultFontFamily: fontFiles[0]?.includes('DejaVu') ? 'DejaVu Serif' : 'Georgia' }
export const raster = (w, h, body, scale = 2) => new Resvg(svg(w, h, body, scale), { font }).render().asPng()
export const shadow = (x,y,a,b) => e(x,y,a,b,'url(#shade)','none')
export const bolt = (x,y) => e(x,y,2.7,2.5,'#d4ad75','#675244',.9) + p(`M${x-1} ${y+1}l2-2`,'none','#795d47',.7)
export const grain = (x,y,width) => at(x,y,p(`M0 2q${width*.22} 4 ${width*.43} 1t${width*.57} 1M${width*.14} 10q${width*.33} -3 ${width*.59} 0`,'none','#78543f',1.1,'opacity=".51"') +
  p(`M2 0q${width*.22} 4 ${width*.45} 2t${width*.52} 1`,'none','#f6d7a1',1.1,'opacity=".60"'))
const pack = i => `url(#pack${i%8})`
export const tone = i => palette[i%8]
const words = ['MOSS','MIMO','LARK','OONA','ABU','LULU','TILO','KINO','NAMI','RUE','NOLA','ZEST']
const labelWord = (i, x, y, z, color = ink) => motifText(x,y,z,words[i%words.length],color,'letter-spacing=".7"')
export function sprig(x,y,color,kind=0) {
  const motifs = [
    p('M-9 4Q-4-2 0 5Q3-3 10-4Q9 5 0 8Q-7 9-9 4Z',color,'none') + p('M0 10V-10','none',color,1.7),
    repeat(6,i=>rotate(i*60,0,0,e(0,-6,2.9,5,color,'none'))) + e(0,0,2.5,2.5,'#f5deb0','none'),
    p('M0-11L10 0 0 11-10 0Z',color,'none') + e(0,0,4,4,'#f7dfae','none'),
    p('M-10 4q4-12 10-5 4 4 10-7-1 13-9 14-6 0-11-2Z',color,'none'),
    e(0,0,9,8,color,'none') + p('M0-5l1-6 6 3M-2-3l-3 2','none','#f5dfaf',1.5),
    p('M-11 8Q-6-9-2 3 3-12 10 8Z',color,'none') + p('M-9 8h18','none','#f6dfa9',1.5),
  ]
  return at(x,y,motifs[kind%motifs.length])
}
const fine = (x,y,w,color=ink) => repeat(3,j=>p(`M${x+(j%2)*2} ${y+j*3.6}h${w-j*2}`,'none',color,1,'opacity=".63"'))
const bands = (x,y,w,color) => repeat(5,j=>p(`M${x+j*w/5} ${y}l3 5`,'none',color,1.15,'opacity=".73"'))
function badge(i,x,y,w,h) {
  const [a,b,c]=tone(i)
  if(i%4===0) return r(x,y,w,h,milk,c,1.1,3)+sprig(x+w/2,y+h*.41,b,i)+labelWord(i,x+w/2,y+h-4,Math.min(10,w*.23),c)
  if(i%4===1) return r(x,y,w,h,c,'none',0,3)+p(`M${x} ${y+h*.64}l${w} ${-h*.43}v${h*.44}l${-w} ${h*.35}Z`,a,'none')+labelWord(i,x+w/2,y+h*.32,Math.min(9,w*.22),milk)+bands(x+4,y+h-8,w-10,milk)
  if(i%4===2) return r(x,y,w,h,'#e7dfbb',c,.8,2)+labelWord(i,x+w/2,y+h*.24,Math.min(10,w*.21),c)+sprig(x+w/2,y+h*.61,c,i)+p(`M${x+3} ${y+h-4}h${w-6}`,'none',b,1.3)
  return r(x,y,w,h,a,c,1,4)+poly([[x,y+5],[x+w,y+5],[x+w-4,y+h*.43],[x+3,y+h*.43]],c,'none')+labelWord(i,x+w/2,y+h*.32,Math.min(10,w*.22),milk)+sprig(x+w/2,y+h*.69,c,i)
}
const glint=(d)=>p(d,'none','#fff1ce',2,'opacity=".74"')

// A die has its own readable aspect. Surplus space on a sticker is left transparent.
export const fitArt = (w, h, art, aspect = 1, floor = .95) => {
  const height = Math.min(h, w / aspect)
  const width = height * aspect
  return scaled((w - width) / 2, (h - height) * floor, width, height, art)
}
const goodsAspect = {
  tin: 1.13, carton: .91, 'open-carton': 1.04, bag: .85, sack: .92, jar: .82, round: 1.06,
  'open-jar': 1.02, beans: .83, soda: .65, bottle: .67, oil: .87, can: .83, milk: .88, lid: 1.24,
  scoop: 1.1, packet: 1.29, ticket: 1.45, book: 1.04, envelope: 1.38, pencils: .82,
  tape: .96, twine: .87, cup: 1.23, basket: 1.34, fruit: 1.25, 'fruit-loose': 1,
  'hang-bag': .77, 'paper-fold': .93, 'oil-tin': .79, 'oil-pair': 1.2,
}

export function goods(kind,w,h,i=0) {
  const [a,b,c] = tone(i)
  const rect = (x,y,w,h,fill,rx=3) => r(x,y,w,h,fill,c,1.5,rx)
  let art
  switch(kind) {
    case 'tin':
      art = shadow(51,91,45,8)+rect(9,29,82,62,pack(i),8)+rect(8,20,84,18,a,6)+p('M13 18l10-8h61l8 10-9 9H17Z',a,c)+r(23,14,54,6,milk,'none',0,2)+glint('M13 34v46m4-49h66')+badge(i,22,44,55,36)+bands(19,81,61,a); break
    case 'carton':
      art = shadow(51,94,44,6)+poly([[12,24],[26,12],[78,12],[90,19],[89,83],[76,96],[12,89]],pack(i),c)+poly([[12,24],[74,32],[90,19],[78,12],[26,12]],a,c)+poly([[74,32],[90,19],[89,83],[76,96]],b,c)+badge(i+4,18,34,49,46)+glint('M15 27l55 7v51')+fine(78,61,7,milk); break
    case 'open-carton':
      art = shadow(48,93,45,6)+poly([[10,41],[24,29],[83,27],[93,39],[89,86],[75,96],[13,90]],boxPaper,c)+poly([[10,41],[26,50],[82,48],[93,39],[83,27],[24,29]],'#694b39')+poly([[10,41],[3,26],[19,14],[24,29]],a)+poly([[83,27],[89,15],[98,24],[93,39]],a)+poly([[17,43],[78,41],[75,96],[13,90]],pack(i),c)+badge(i,20,51,48,37)+glint('M13 41l6 6 59-4'); break
    case 'hang-bag':
      art = shadow(50,94,36,5)+p('M23 23h20V12q5-12 16-8 7 4 4 12l-6 4-4-5 5-4q-4-5-9 3v9h27l4 13-4 12 8 37-11 10H28L16 86l9-40Z',pack(i),c,2)+
        p('M24 26h51l3 9H23Zm0 54q25 11 55 0l3 8-10 5H29Z',a,c,1.2)+
        p('M26 42l7 10-6 22m45-29-5 16 7 11','none','#f9e4b7',1.7)+badge(i,30,42,41,33); break
    case 'paper-fold':
      art = shadow(51,94,43,6)+p('M19 90L12 74l6-39 7-13 3-11 47 2 4 13 7 13 4 47-14 10Z',boxPaper,c,2)+
        p('M26 13l52 3-5 13-49-4Zm49 18 11 7 4 48-13 10-6-16Z',a,c,1.6)+
        p('M17 70l15 12 40 2m-53 0 9-3m51-47-5 10 8 25M30 18l35 2','none','#f5ddb1',1.7)+
        r(29,36,41,37,'#f2dfa9',c,.9,2)+sprig(49,48,b,i)+labelWord(i,49,67,8,c); break
    case 'bag':
    case 'sack': {
      const burlap=kind==='sack', d=burlap?'M36 13L62 12 72 24Q92 45 90 81L84 91Q57 100 18 92L10 81Q12 45 30 25Z':'M16 10l64 1 8 10-3 19 6 42-7 9-66 3-8-13 6-33-4-22Z'
      art=shadow(50,93,44,6)+p(d,burlap?fabric:pack(i),c)+p(d,burlap?'url(#woven)':'url(#rib)','none',0,'opacity=".39"')+
        (burlap?p('M28 25q16 6 43-1m-36-9 1 7m25-8-2 8m-5 3q-4-22 11-13l-10 13m-1-1 16 12','none',c,2.4):p('M15 22q34 4 69-1m-72 62 22 4 52-5','none',milk,2.2))+
        badge(i,26,35,48,42)+p('M20 47l4 10-5 12m55-22 6 12-6 16M16 79q20 9 66 2','none',c,1.8,'opacity=".56"')+
        (burlap?p('M33 27q-17 21-17 38m56-37q15 21 13 40M20 85q13 6 21 4m34-7 8-6','none','#80634c',1.3):'')+
        glint('M31 29l-7 11m-6 30-1 9'); break
    }
    case 'jar':
    case 'round':
    case 'open-jar':
    case 'beans': {
      const glass=kind==='jar'||kind==='beans', open=kind==='open-jar'
      const outline='M16 28Q50 17 84 28v49c1 16-67 19-68 0Z'
      art=shadow(50,92,42,6)+p(outline,glass?'#b7c6a4':pack(i),c)+
        (glass?repeat(24,j=>{const x=22+(j%5)*13+(j%3);const y=42+Math.floor(j/5)*9+(j%2)*2
          const hue=j%5===0?milk:j%3===0?c:b
          const seed=i%3===0?e(x,y,3.9,3.1,hue,c,.51):i%3===1?p(`M${x-5} ${y}q3-6 9-3l1 4q-4 4-10-1Z`,hue,c,.65):e(x,y,6,2.35,hue,c,.58)
          return rotate(j*37,x,y,seed)}):p('M19 74q33 12 62 0','none',milk,2))+
        e(50,29,35,12,open?'#563f37':a,c,2)+
        (open?repeat(10,j=>e(28+j%5*11,28+Math.floor(j/5)*7,4.5,3.25,j%2?milk:b,c,.55)):
          e(50,23,36,11,a,c,1.75)+p('M16 24v7q34 17 68 0v-7q-36 18-68 0Z',b,c)+
          p('M22 22q18-11 45-4','none',milk,2.3)+bands(19,28,60,milk))+
        (kind==='beans'?r(29,73,44,14,'#e6daa8',c,.85,2)+labelWord(i,51,83,7,c):badge(i,36,49,34,29))+
        glint('M22 41v31m3 7q25 9 46 3'); break
    }
    case 'soda':
    case 'bottle':
    case 'oil': {
      const oil=kind==='oil', soda=kind==='soda'
      const d=oil?'M39 11h21v13q1 8 20 17l4 12v35q-20 12-66 1V55q1-12 19-27Z':soda?'M39 13h23v17q3 15 10 21l-1 12q12 14 4 27-23 12-52 0-7-13 4-28l-1-12q12-13 13-25Z':'M42 12h17l3 24q1 7 14 17l3 31q0 10-25 11-31 0-32-8l3-35q12-11 14-20Z'
      art=shadow(50,95,37,4)+p(d,pack(i),c,2.15)+
        p(oil?'M72 47h15q13 12 0 28h-9v-9h8q5-8-2-13H72Z':'M29 72q15 9 43 0l4 14q-21 14-53 2Z',oil?a:b,c,1.55)+
        rect(37,10,26,10,c,2)+bands(39,12,21,a)+p('M33 49q9-7 11-22m-16 32l-3 24m34-43 7 11','none',milk,2.7,'opacity=".78"')+
        badge(i,31,53,39,27)+glint('M31 86q11 5 22 4'); break
    }
    case 'can':
      art=shadow(50,95,38,5)+p('M18 23h64v60q-5 15-32 15-30-2-32-14Z',pack(i),c,2)+e(50,24,33,11,metal,c,1.8)+e(55,22,9,3,'none',c,1)+p('M19 81q27 15 62 1v5q-28 15-63-1Z',metal,c,1.3)+badge(i,25,40,50,36)+glint('M23 38v39'); break
    case 'oil-tin':
      art=shadow(50,95,44,6)+poly([[12,19],[24,10],[78,10],[88,20],[88,82],[76,94],[12,90]],pack(i),c,2)+
        poly([[12,19],[75,25],[88,20],[78,10],[24,10]],metal,c)+poly([[75,25],[88,20],[88,82],[76,94]],b,c)+
        r(25,5,20,8,a,c,1.5,1)+p('M47 11q4-13 23-9l6 9h-7q-9-8-14 1Z',metal,c,1.6)+
        p('M18 25l53 5m-53 5v49l52 5','none',milk,1.9)+badge(i,23,39,43,39); break
    case 'oil-pair':
      art=at(1,5,goods('oil-tin',55,88,i))+at(42,7,goods('oil',58,93,i+2)); break
    case 'milk':
      art=shadow(49,96,40,4)+poly([[16,32],[31,12],[70,12],[85,26],[83,85],[69,96],[18,91]],milk,c)+poly([[16,32],[33,27],[69,36],[85,26],[70,12],[31,12]],a,c)+poly([[69,36],[85,26],[83,85],[69,96]],b,c)+rect(33,6,38,9,a,1)+badge(i,22,44,42,34)+p('M19 82l48 5 15-10v8L69 95l-50-5Z',pack(i),c)+fine(73,62,7,milk)+glint('M22 37v39'); break
    case 'lid':
      art=shadow(51,81,43,14)+p('M10 51q36-25 78-2v19q-9 23-61 17L11 74Z',pack(i),c,2)+e(49,50,40,23,a,c,2)+e(49,49,32,16,'none',milk,2)+sprig(49,50,c,i)+bands(20,69,62,c); break
    case 'scoop':
      art=rotate(-16,51,52,p('M40 52l40-26q11-4 13 2l-2 6-45 30Z',paleWood,c,2)+p('M13 45q14-8 31 4l4 14q-8 18-31 18Q5 75 6 57Z',metal,c,2)+p('M15 48q16-8 28 5l-5 14-19 6-9-12Z','#acb3a1',c)+glint('M14 56l5 9 15-4')+bolt(46,56)); break
    case 'packet':
    case 'ticket':
      art=rotate(i%2?6:-8,50,50,rect(9,24,83,56,kind==='ticket'?milk:a,2)+
        p('M15 30h71m-71 43h71','none',c,1.3,'stroke-dasharray="2 3"')+fine(49,47,31,c)+sprig(30,55,c,i)+labelWord(i,62,42,10,c)); break
    case 'book':
    case 'envelope':
      art=shadow(52,94,43,7)+rotate(i%2?-5:5,50,52,p('M9 19h73l11 11-2 56-12 9-68-5Z',pack(i),c,1.7)+
        (kind==='book'?p('M15 77l66 6 11-7-1 10-12 9-68-5Z',milk,c)+p('M21 20v57','none',c,3)+badge(i,33,28,43,40):
          p('M11 22l40 40 34-37M11 81l25-24m45 28L65 57','none',c,1.6)+sprig(52,64,c,i)+r(64,31,10,12,milk,c,.9))); break
    case 'pencils':
      art=shadow(53,91,41,6)+repeat(6,j=>rotate((j-2)*5,50,78,at(30+j*7,0,p('M0 70V25l3-16 5 16v45Z',tone(i+j)[1],c)+p('M0 25l3-16 5 16Z',milk,c,1.2)+p('M2 14l1-5 2 5Z',c,c,1))))+
        p('M16 51Q50 61 84 51l-7 36q-21 14-53 2Z',pack(i),c)+p('M21 61q31 10 59-1','none',milk,2)+sprig(51,72,milk,i); break
    case 'tape':
    case 'twine':
      art=shadow(48,90,42,7)+p('M15 34h70v38q-8 26-35 25-24 0-35-22Z',pack(i),c,2)+
        e(50,39,37,25,a,c,2)+e(50,38,17,12,kind==='tape'?milk:b,c,1.7)+
        p(kind==='tape'?'M44 42q7-11 19-6M19 65q26 22 61 1':'M18 60q30 24 63 0M20 70q34 20 59-1M25 83q21 14 52-4M54 39q48 15 38 43','none',c,1.9)+glint('M20 36q7-15 20-18'); break
    case 'cup':
      art=shadow(47,93,44,7)+p('M68 42q25-29 27-3 0 28-26 29l1-8q14 0 18-18 1-16-17 9Z',milk,c,2)+p('M11 34h67l-6 47Q55 96 19 82Z',a,c,2)+e(45,35,34,14,c,ink,1.6)+e(45,36,29,10,'#849187',milk,2)+p('M18 58q10 4 19 4m-17 6 12 3m-10 6 14 3','none',c,1.5)+glint('M16 49l5 28'); break
    case 'basket':
    case 'fruit': {
      const fruit=kind==='fruit'
      art=shadow(50,91,48,8)+e(50,49,44,23,'#654f3e',c,2)+repeat(8,j=>{
        const x=19+(j%4)*20+(j>=4?5:0), y=j<4?40:55
        return fruit?e(x,y,11,13,tone(i+j%2)[0],c,1.26)+e(x-3,y-4,3,3,'#ffe6b0','none')+
          p(`M${x} ${y-11}q4-7 10-5-4 7-10 5Z`,'#618060',c,1):rotate(j*7-25,x,y,rect(x-10,y-11,20,22,pack(i+j%4),2))
      })+p('M6 51q39 24 88 0L85 82q-40 23-72-1Z',paleWood,c,2)+p('M6 56q42 21 88 0M10 65q42 22 81 0m-78 8q35 20 75-1','none',c,1.45)+
        patternBasket(); break
    }
    case 'fruit-loose':
      art=shadow(49,86,37,8)+e(48,57,30,29,pack(i),c,2)+e(42,47,9,12,a,'none')+
        p('M46 30q16-19 33-10-8 12-31 13M46 34l-3-15','url(#teal)',c,2)+glint('M31 50q1-7 7-11'); break
    default: throw new Error('Unknown grocery sticker ' + kind)
  }
  return fitArt(w,h,art,goodsAspect[kind])
}
const patternBasket = () => repeat(8,j=>p(`M${15+j*10} ${58+(4-Math.abs(j-3.5))*2}l${j<4?4:-4} 23`,'none','#98653e',1.35))
export const price = (w,h,i,word) => rotate(i%2?4:-4,w/2,h/2,
  r(3,3,w-6,h-6,'#f5dfad','#85654b',1.1,2.2)+r(6,6,w-12,h-12,'none','#b27e56',.7,1)+
  motifText(w/2,h*.67,Math.min(h*.50,w*.27),word??['2.5','7.5','12','3','16','9','5','18'][i%8],tone(i)[2]))
export const receipt = (w,h,i,word='LOT') => fitArt(w,h,rotate(i%2?-8:6,50,50,
  p('M20 5h62l-3 88-10-4-7 6-9-5-9 5-10-5-11 6Z','#fff1cc','#967758',1.7)+
  r(40,8,21,10,metal,ink,1.45,3)+motifText(50,35,15,word)+fine(31,44,37)+fine(31,63,40)+p('M58 78l7 7 10-13','none','#8d594f',2.4)),.88,.5)
